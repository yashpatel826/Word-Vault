-- DROP existing tables to prevent "relation already exists" errors
DROP TABLE IF EXISTS user_word_status CASCADE;
DROP TABLE IF EXISTS remarks CASCADE;
DROP TABLE IF EXISTS connections CASCADE;
DROP TABLE IF EXISTS words CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS list_members CASCADE;
DROP TABLE IF EXISTS lists CASCADE;

-- 0. Profiles table (for user lookups)
CREATE TABLE profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1. Create words table
CREATE TABLE words (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    word TEXT NOT NULL,
    canonical_meaning TEXT,
    added_by UUID REFERENCES auth.users(id),
    added_by_name TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create remarks table
CREATE TABLE remarks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    word_id UUID REFERENCES words(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id),
    user_name TEXT,
    remark_text TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create user_word_status table (For Spaced Repetition)
CREATE TABLE user_word_status (
    word_id UUID REFERENCES words(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT CHECK (status IN ('learning', 'known')) DEFAULT 'learning',
    last_reviewed_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (word_id, user_id)
);

-- 4. Create connections table (For Friend Sharing)
CREATE TABLE connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    requester_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    receiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT CHECK (status IN ('pending', 'accepted')) DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(requester_id, receiver_id)
);

-- 5. Enable Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE words ENABLE ROW LEVEL SECURITY;
ALTER TABLE remarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_word_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE connections ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies

-- CONNECTIONS
CREATE POLICY "Anyone can read profiles" ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can view their own connections"
    ON connections FOR SELECT
    USING (auth.uid() = requester_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can request connections"
    ON connections FOR INSERT
    WITH CHECK (auth.uid() = requester_id);

CREATE POLICY "Receivers can accept connections"
    ON connections FOR UPDATE
    USING (auth.uid() = receiver_id);

CREATE POLICY "Users can delete their connections"
    ON connections FOR DELETE
    USING (auth.uid() = requester_id OR auth.uid() = receiver_id);


-- WORDS
-- Users can see their own words and their friends' words
CREATE POLICY "Users can see connected words"
    ON words FOR SELECT
    USING (
        added_by = auth.uid() OR 
        added_by IN (
            SELECT requester_id FROM connections WHERE receiver_id = auth.uid() AND status = 'accepted'
            UNION
            SELECT receiver_id FROM connections WHERE requester_id = auth.uid() AND status = 'accepted'
        )
    );

-- Users can insert their own words
CREATE POLICY "Users can insert words"
    ON words FOR INSERT
    WITH CHECK (added_by = auth.uid());

-- Users can update words they added
CREATE POLICY "Users can update their own words"
    ON words FOR UPDATE
    USING (added_by = auth.uid());

-- Users can delete words they added
CREATE POLICY "Users can delete their own words"
    ON words FOR DELETE
    USING (added_by = auth.uid());

-- REMARKS
-- Users can see remarks on words they have access to
CREATE POLICY "Users can read connected remarks"
    ON remarks FOR SELECT
    USING (
        word_id IN (
            SELECT id FROM words WHERE 
                added_by = auth.uid() OR 
                added_by IN (
                    SELECT requester_id FROM connections WHERE receiver_id = auth.uid() AND status = 'accepted'
                    UNION
                    SELECT receiver_id FROM connections WHERE requester_id = auth.uid() AND status = 'accepted'
                )
        )
    );

-- Users can insert remarks on words they have access to
CREATE POLICY "Users can insert connected remarks"
    ON remarks FOR INSERT
    WITH CHECK (
        word_id IN (
            SELECT id FROM words WHERE 
                added_by = auth.uid() OR 
                added_by IN (
                    SELECT requester_id FROM connections WHERE receiver_id = auth.uid() AND status = 'accepted'
                    UNION
                    SELECT receiver_id FROM connections WHERE requester_id = auth.uid() AND status = 'accepted'
                )
        ) AND user_id = auth.uid()
    );

-- Users can update their own remarks
CREATE POLICY "Users can update their own remarks"
    ON remarks FOR UPDATE
    USING (user_id = auth.uid());

-- Users can delete their own remarks
CREATE POLICY "Users can delete their own remarks"
    ON remarks FOR DELETE
    USING (user_id = auth.uid());

-- USER WORD STATUS (Spaced Repetition)
-- Users can only see and manage their own statuses
CREATE POLICY "Users manage their own word status"
    ON user_word_status FOR ALL
    USING (user_id = auth.uid());

-- TRIGGERS
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Note: You may need to drop this trigger if recreating
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
