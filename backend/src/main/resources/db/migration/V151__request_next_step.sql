-- V69 (DC-FR-06): what happens next if the partner says yes. Optional.
ALTER TABLE communication_messages ADD COLUMN next_step VARCHAR(1000);
