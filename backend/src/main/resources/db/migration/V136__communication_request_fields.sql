-- V66 (D-66-15, GS-FR-22): a request also says what the partner misses by saying no, my proof, and the result.
ALTER TABLE communication_messages ADD COLUMN their_loss VARCHAR(2000);
ALTER TABLE communication_messages ADD COLUMN my_proof VARCHAR(2000);
ALTER TABLE communication_messages ADD COLUMN result VARCHAR(2000);
