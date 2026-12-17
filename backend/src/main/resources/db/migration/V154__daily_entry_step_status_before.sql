-- V69 (eng review T2, CEO R3): the dream step's status just before the Daily Log ticked it done, so Undo can put
-- it back. Null when the tick did not change the step (it was already Completed) and for every tick before V69.
ALTER TABLE daily_entries ADD COLUMN step_status_before VARCHAR(32);
