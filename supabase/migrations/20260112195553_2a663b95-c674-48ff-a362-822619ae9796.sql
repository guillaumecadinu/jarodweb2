-- Drop the existing unique constraint on article (which is global)
ALTER TABLE public.price_table DROP CONSTRAINT IF EXISTS price_table_article_key;

-- Add a new unique constraint on (article, user_id) so each user can have their own articles
ALTER TABLE public.price_table ADD CONSTRAINT price_table_article_user_unique UNIQUE (article, user_id);