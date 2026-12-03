-- V38.12: a message written for a helper of an obstacle ("Write a message")
-- remembers that obstacle and helper, so the obstacle can show the message
-- under its helper. Both are optional; deleting either leaves the message.
ALTER TABLE communication_messages ADD COLUMN related_obstacle_id BIGINT REFERENCES obstacles(id) ON DELETE SET NULL;
ALTER TABLE communication_messages ADD COLUMN related_helper_id BIGINT REFERENCES helpers(id) ON DELETE SET NULL;
CREATE INDEX idx_communication_messages_obstacle ON communication_messages (related_obstacle_id);
