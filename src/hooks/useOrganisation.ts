import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type OrganisationPlan = 'independent' | 'evolution';
export type UserRole = 'owner' | 'member';

export interface Organisation {
  id: string;
  name: string;
  plan: OrganisationPlan;
  owner_user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrganisationMember {
  id: string;
  organisation_id: string;
  user_id: string;
  role: UserRole;
  created_at: string;
  user_email?: string;
}

export interface Technician {
  id: string;
  organisation_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  active: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
  distribution_category_cuivre: string | null;
  distribution_category_fibre: string | null;
  praxedo_deduction: boolean | null;
  praxedo_amount: number | null;
  material_deduction: number | null;
}

interface UseOrganisationReturn {
  organisation: Organisation | null;
  members: OrganisationMember[];
  technicians: Technician[];
  userRole: UserRole | null;
  isEvolutionPlan: boolean;
  isOwner: boolean;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  updateOrganisationName: (name: string) => Promise<boolean>;
  addTechnician: (name: string, email?: string, phone?: string, distribution_category_cuivre?: string, distribution_category_fibre?: string, praxedo_deduction?: boolean, material_deduction?: number) => Promise<Technician | null>;
  updateTechnician: (id: string, data: Partial<Technician>) => Promise<boolean>;
  deleteTechnician: (id: string) => Promise<boolean>;
  inviteMember: (email: string) => Promise<boolean>;
  removeMember: (memberId: string) => Promise<boolean>;
  getDefaultTechnician: () => Technician | null;
}

export function useOrganisation(): UseOrganisationReturn {
  const [organisation, setOrganisation] = useState<Organisation | null>(null);
  const [members, setMembers] = useState<OrganisationMember[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrganisationData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setOrganisation(null);
        setMembers([]);
        setTechnicians([]);
        setUserRole(null);
        return;
      }

      // Get user's organisation membership
      const { data: membershipData, error: membershipError } = await supabase
        .from('organisation_members')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (membershipError || !membershipData) {
        // User doesn't have an organisation - this is normal for independent users
        setOrganisation(null);
        setMembers([]);
        setTechnicians([]);
        setUserRole(null);
        setLoading(false);
        return;
      }

      setUserRole(membershipData.role as UserRole);

      // Get organisation details
      const { data: orgData, error: orgError } = await supabase
        .from('organisations')
        .select('*')
        .eq('id', membershipData.organisation_id)
        .single();

      if (orgError || !orgData) {
        // Organisation not found - reset state without error
        setOrganisation(null);
        setMembers([]);
        setTechnicians([]);
        setLoading(false);
        return;
      }

      setOrganisation(orgData as Organisation);

      // Get all members
      const { data: membersData, error: membersError } = await supabase
        .from('organisation_members')
        .select('*')
        .eq('organisation_id', orgData.id);

      if (!membersError && membersData) {
        setMembers(membersData as OrganisationMember[]);
      }

      // Get all technicians
      const { data: techniciansData, error: techniciansError } = await supabase
        .from('technicians')
        .select('*')
        .eq('organisation_id', orgData.id)
        .order('is_default', { ascending: false })
        .order('name', { ascending: true });

      if (!techniciansError && techniciansData) {
        setTechnicians(techniciansData as Technician[]);
      }

    } catch (err) {
      console.error('Error fetching organisation:', err);
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrganisationData();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      fetchOrganisationData();
    });

    return () => subscription.unsubscribe();
  }, [fetchOrganisationData]);

  const updateOrganisationName = async (name: string): Promise<boolean> => {
    if (!organisation) return false;

    const { error } = await supabase
      .from('organisations')
      .update({ name, updated_at: new Date().toISOString() })
      .eq('id', organisation.id);

    if (error) {
      console.error('Error updating organisation name:', error);
      return false;
    }

    setOrganisation(prev => prev ? { ...prev, name } : null);
    return true;
  };

  const addTechnician = async (
    name: string, 
    email?: string, 
    phone?: string,
    distribution_category_cuivre?: string,
    distribution_category_fibre?: string,
    praxedo_deduction?: boolean,
    material_deduction?: number
  ): Promise<Technician | null> => {
    if (!organisation || organisation.plan !== 'evolution' || userRole !== 'owner') return null;

    const { data, error } = await supabase
      .from('technicians')
      .insert({
        organisation_id: organisation.id,
        name,
        email: email || null,
        phone: phone || null,
        active: true,
        is_default: false,
        distribution_category_cuivre: distribution_category_cuivre || '1.7',
        distribution_category_fibre: distribution_category_fibre || '1.7',
        praxedo_deduction: praxedo_deduction || false,
        material_deduction: material_deduction || 0
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding technician:', error);
      return null;
    }

    const newTechnician = data as Technician;
    setTechnicians(prev => [...prev, newTechnician]);
    return newTechnician;
  };

  const updateTechnician = async (id: string, updates: Partial<Technician>): Promise<boolean> => {
    if (userRole !== 'owner') return false;
    
    const { error } = await supabase
      .from('technicians')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error updating technician:', error);
      return false;
    }

    setTechnicians(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
    return true;
  };

  const deleteTechnician = async (id: string): Promise<boolean> => {
    if (userRole !== 'owner') return false;
    
    const technician = technicians.find(t => t.id === id);
    if (!technician || technician.is_default) return false;

    const { error } = await supabase
      .from('technicians')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting technician:', error);
      return false;
    }

    setTechnicians(prev => prev.filter(t => t.id !== id));
    return true;
  };

  const inviteMember = async (email: string): Promise<boolean> => {
    if (!organisation || organisation.plan !== 'evolution') return false;
    
    // Note: This would typically involve an edge function to send invitation emails
    // For now, we'll just log a message
    console.log('Member invitation would be sent to:', email);
    return false;
  };

  const removeMember = async (memberId: string): Promise<boolean> => {
    const member = members.find(m => m.id === memberId);
    if (!member || member.role === 'owner') return false;

    const { error } = await supabase
      .from('organisation_members')
      .delete()
      .eq('id', memberId);

    if (error) {
      console.error('Error removing member:', error);
      return false;
    }

    setMembers(prev => prev.filter(m => m.id !== memberId));
    return true;
  };

  const getDefaultTechnician = (): Technician | null => {
    return technicians.find(t => t.is_default) || technicians[0] || null;
  };

  return {
    organisation,
    members,
    technicians,
    userRole,
    isEvolutionPlan: organisation?.plan === 'evolution',
    isOwner: userRole === 'owner',
    loading,
    error,
    refetch: fetchOrganisationData,
    updateOrganisationName,
    addTechnician,
    updateTechnician,
    deleteTechnician,
    inviteMember,
    removeMember,
    getDefaultTechnician
  };
}
