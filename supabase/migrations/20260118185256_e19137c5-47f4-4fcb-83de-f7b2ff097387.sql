-- Update increment_csv_import function to allow 10 free imports instead of 3
CREATE OR REPLACE FUNCTION public.increment_csv_import(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_count integer;
  user_plan text;
  max_imports integer;
BEGIN
  -- Get or create user usage record
  INSERT INTO user_usage (user_id, csv_imports_count, plan)
  VALUES (p_user_id, 0, 'free')
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Get current usage
  SELECT csv_imports_count, plan INTO current_count, user_plan
  FROM user_usage
  WHERE user_id = p_user_id;
  
  -- Determine max imports based on plan
  IF user_plan = 'free' THEN
    max_imports := 10;
  ELSE
    max_imports := 999999; -- Unlimited for paid plans
  END IF;
  
  -- Check if user can import
  IF current_count >= max_imports THEN
    RETURN json_build_object(
      'success', false,
      'error', 'limit_reached',
      'current_count', current_count,
      'max_imports', max_imports
    );
  END IF;
  
  -- Increment counter
  UPDATE user_usage
  SET csv_imports_count = csv_imports_count + 1,
      updated_at = now()
  WHERE user_id = p_user_id;
  
  RETURN json_build_object(
    'success', true,
    'current_count', current_count + 1,
    'max_imports', max_imports
  );
END;
$$;

-- Update get_user_usage function to reflect 10 free imports
CREATE OR REPLACE FUNCTION public.get_user_usage(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  usage_record record;
  max_imports integer;
BEGIN
  -- Get or create user usage record
  INSERT INTO user_usage (user_id, csv_imports_count, plan)
  VALUES (p_user_id, 0, 'free')
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Get usage
  SELECT * INTO usage_record
  FROM user_usage
  WHERE user_id = p_user_id;
  
  -- Determine max imports based on plan
  IF usage_record.plan = 'free' THEN
    max_imports := 10;
  ELSE
    max_imports := 999999;
  END IF;
  
  RETURN json_build_object(
    'current_count', usage_record.csv_imports_count,
    'max_imports', max_imports,
    'plan', usage_record.plan,
    'can_import', usage_record.csv_imports_count < max_imports
  );
END;
$$;