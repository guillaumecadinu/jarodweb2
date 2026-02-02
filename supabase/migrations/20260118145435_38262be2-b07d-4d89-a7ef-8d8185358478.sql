-- Create table to track user usage/limits
CREATE TABLE public.user_usage (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  csv_imports_count INTEGER NOT NULL DEFAULT 0,
  plan TEXT NOT NULL DEFAULT 'free',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_usage ENABLE ROW LEVEL SECURITY;

-- Users can view their own usage
CREATE POLICY "Users can view their own usage"
ON public.user_usage
FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert their own usage record
CREATE POLICY "Users can insert their own usage"
ON public.user_usage
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own usage
CREATE POLICY "Users can update their own usage"
ON public.user_usage
FOR UPDATE
USING (auth.uid() = user_id);

-- Create function to increment CSV import count
CREATE OR REPLACE FUNCTION public.increment_csv_import(p_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_count INTEGER;
  user_plan TEXT;
  max_imports INTEGER;
BEGIN
  -- Get or create usage record
  INSERT INTO user_usage (user_id, csv_imports_count, plan)
  VALUES (p_user_id, 0, 'free')
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Get current usage
  SELECT csv_imports_count, plan INTO current_count, user_plan
  FROM user_usage
  WHERE user_id = p_user_id;
  
  -- Determine max imports based on plan
  IF user_plan = 'free' THEN
    max_imports := 3;
  ELSE
    max_imports := 999999; -- Unlimited for paid plans
  END IF;
  
  -- Check if user can import
  IF current_count >= max_imports THEN
    RETURN json_build_object(
      'success', false,
      'error', 'limit_reached',
      'current_count', current_count,
      'max_imports', max_imports,
      'plan', user_plan
    );
  END IF;
  
  -- Increment count
  UPDATE user_usage
  SET csv_imports_count = csv_imports_count + 1,
      updated_at = now()
  WHERE user_id = p_user_id;
  
  RETURN json_build_object(
    'success', true,
    'current_count', current_count + 1,
    'max_imports', max_imports,
    'plan', user_plan
  );
END;
$$;

-- Create function to get user usage
CREATE OR REPLACE FUNCTION public.get_user_usage(p_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  usage_record RECORD;
  max_imports INTEGER;
BEGIN
  -- Get or create usage record
  INSERT INTO user_usage (user_id, csv_imports_count, plan)
  VALUES (p_user_id, 0, 'free')
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Get usage
  SELECT csv_imports_count, plan INTO usage_record
  FROM user_usage
  WHERE user_id = p_user_id;
  
  -- Determine max imports based on plan
  IF usage_record.plan = 'free' THEN
    max_imports := 3;
  ELSE
    max_imports := 999999;
  END IF;
  
  RETURN json_build_object(
    'csv_imports_count', usage_record.csv_imports_count,
    'max_imports', max_imports,
    'plan', usage_record.plan,
    'remaining', GREATEST(0, max_imports - usage_record.csv_imports_count)
  );
END;
$$;