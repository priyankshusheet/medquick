-- Migration: Add staff verification fields for return requests
-- This adds fields to track staff who process returns and their verification reasons

-- Add new columns to return_requests table if they don't exist
DO $$
BEGIN
    -- Add processed_by_name column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'return_requests' AND column_name = 'processed_by_name'
    ) THEN
        ALTER TABLE return_requests ADD COLUMN processed_by_name TEXT;
    END IF;

    -- Add staff_verification_reason column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'return_requests' AND column_name = 'staff_verification_reason'
    ) THEN
        ALTER TABLE return_requests ADD COLUMN staff_verification_reason TEXT;
    END IF;

    -- Add staff action timestamp
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'return_requests' AND column_name = 'staff_action_at'
    ) THEN
        ALTER TABLE return_requests ADD COLUMN staff_action_at TIMESTAMP WITH TIME ZONE;
    END IF;
END $$;

-- Create index on processed_by for faster staff performance queries
CREATE INDEX IF NOT EXISTS idx_return_requests_processed_by ON return_requests(processed_by);

-- Create index on status for faster filtering
CREATE INDEX IF NOT EXISTS idx_return_requests_status ON return_requests(status);

-- Create index on created_at for date-based queries
CREATE INDEX IF NOT EXISTS idx_return_requests_created_at ON return_requests(created_at DESC);

-- Add a comment to the table
COMMENT ON TABLE return_requests IS 'Stores customer return and replacement requests with full staff audit trail';

-- Create or update the function to notify on return request changes
CREATE OR REPLACE FUNCTION notify_return_request_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Send notification for realtime updates
    PERFORM pg_notify(
        'return_request_changes',
        json_build_object(
            'operation', TG_OP,
            'return_id', COALESCE(NEW.id, OLD.id),
            'return_number', COALESCE(NEW.return_number, OLD.return_number),
            'status', COALESCE(NEW.status, OLD.status),
            'user_id', COALESCE(NEW.user_id, OLD.user_id),
            'processed_by', NEW.processed_by,
            'processed_by_name', NEW.processed_by_name
        )::text
    );
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger for return request notifications
DROP TRIGGER IF EXISTS return_request_change_trigger ON return_requests;
CREATE TRIGGER return_request_change_trigger
    AFTER INSERT OR UPDATE OR DELETE ON return_requests
    FOR EACH ROW EXECUTE FUNCTION notify_return_request_change();

-- Ensure RLS policies are in place
ALTER TABLE return_requests ENABLE ROW LEVEL SECURITY;

-- Policy for customers to view their own return requests
DROP POLICY IF EXISTS "Users can view own return requests" ON return_requests;
CREATE POLICY "Users can view own return requests"
    ON return_requests FOR SELECT
    USING (auth.uid() = user_id OR auth.uid() IN (
        SELECT id FROM auth.users WHERE raw_user_meta_data->>'role' IN ('admin', 'staff')
    ));

-- Policy for customers to create return requests
DROP POLICY IF EXISTS "Users can create own return requests" ON return_requests;
CREATE POLICY "Users can create own return requests"
    ON return_requests FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Policy for staff/admin to update return requests
DROP POLICY IF EXISTS "Staff can update return requests" ON return_requests;
CREATE POLICY "Staff can update return requests"
    ON return_requests FOR UPDATE
    USING (auth.uid() IN (
        SELECT id FROM auth.users WHERE raw_user_meta_data->>'role' IN ('admin', 'staff')
    ));

-- Grant necessary permissions
GRANT ALL ON return_requests TO authenticated;
