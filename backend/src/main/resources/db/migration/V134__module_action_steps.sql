-- V66 (D-66-8, GS-FR-19, BR-12): one action step per module. Ticking it completes the module and unlocks
-- the next; the existing completion rules still count too. Wording is original and pending content review
-- (Q-66-1). Existing completions are not touched.
ALTER TABLE learning_module_content ADD COLUMN action_step VARCHAR(500);
ALTER TABLE module_completions ADD COLUMN action_done_at TIMESTAMP WITH TIME ZONE;

UPDATE learning_module_content SET action_step = 'Write one dream so clearly that a friend could tell when you have reached it.' WHERE module_number = 4 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Pick one belief that holds you back and write a truer sentence to replace it.' WHERE module_number = 1 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Name one fear about your dream and write the smallest test that would check it.' WHERE module_number = 2 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Recall one recent criticism and write the useful part of it in one line.' WHERE module_number = 3 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Write the first three steps of one goal, each with a week you will do it.' WHERE module_number = 5 AND language = 'en';
UPDATE learning_module_content SET action_step = 'List one thing you lack for your next step and one place you could get it.' WHERE module_number = 6 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Write in two sentences why your current dream matters to you and to others.' WHERE module_number = 14 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Choose the first action for your dream and do it within 24 hours.' WHERE module_number = 15 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Find one task this week that a tool, template or person could do with you.' WHERE module_number = 7 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Raise one goal a step higher than feels safe and write what would change.' WHERE module_number = 8 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Name one person who could help your current dream and write why they might say yes.' WHERE module_number = 9 AND language = 'en';
UPDATE learning_module_content SET action_step = 'For one day, note each time you complain and turn one into a next action.' WHERE module_number = 10 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Draft one clear request to a partner: what you ask, why it helps them, by when.' WHERE module_number = 11 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Make one small promise to yourself today and keep it.' WHERE module_number = 12 AND language = 'en';
UPDATE learning_module_content SET action_step = 'Choose tomorrow''s top three tasks tonight, most important first.' WHERE module_number = 13 AND language = 'en';

UPDATE learning_module_content SET action_step = 'សរសេរក្តីស្រមៃមួយឱ្យច្បាស់ ដល់ថ្នាក់មិត្តភក្តិអាចដឹងថាពេលណាអ្នកសម្រេចបាន។' WHERE module_number = 4 AND language = 'km';
UPDATE learning_module_content SET action_step = 'ជ្រើសជំនឿមួយដែលរារាំងអ្នក ហើយសរសេរប្រយោគពិតជាងនេះមកជំនួស។' WHERE module_number = 1 AND language = 'km';
UPDATE learning_module_content SET action_step = 'ដាក់ឈ្មោះការភ័យខ្លាចមួយអំពីក្តីស្រមៃរបស់អ្នក ហើយសរសេរការសាកល្បងតូចបំផុតដើម្បីពិនិត្យវា។' WHERE module_number = 2 AND language = 'km';
UPDATE learning_module_content SET action_step = 'នឹកឃើញការរិះគន់មួយថ្មីៗ ហើយសរសេរផ្នែកដែលមានប្រយោជន៍ក្នុងមួយបន្ទាត់។' WHERE module_number = 3 AND language = 'km';
UPDATE learning_module_content SET action_step = 'សរសេរជំហានបីដំបូងនៃគោលដៅមួយ ដោយនីមួយៗមានសប្តាហ៍ដែលអ្នកនឹងធ្វើ។' WHERE module_number = 5 AND language = 'km';
UPDATE learning_module_content SET action_step = 'រាយរបស់មួយដែលអ្នកខ្វះសម្រាប់ជំហានបន្ទាប់ និងកន្លែងមួយដែលអ្នកអាចរកបាន។' WHERE module_number = 6 AND language = 'km';
UPDATE learning_module_content SET action_step = 'សរសេរជាពីរប្រយោគថាហេតុអ្វីក្តីស្រមៃបច្ចុប្បន្នសំខាន់សម្រាប់អ្នក និងអ្នកដទៃ។' WHERE module_number = 14 AND language = 'km';
UPDATE learning_module_content SET action_step = 'ជ្រើសសកម្មភាពដំបូងសម្រាប់ក្តីស្រមៃរបស់អ្នក ហើយធ្វើវាក្នុងរយៈពេល ២៤ ម៉ោង។' WHERE module_number = 15 AND language = 'km';
UPDATE learning_module_content SET action_step = 'រកកិច្ចការមួយសប្តាហ៍នេះ ដែលឧបករណ៍ គំរូ ឬមនុស្សម្នាក់អាចធ្វើជាមួយអ្នក។' WHERE module_number = 7 AND language = 'km';
UPDATE learning_module_content SET action_step = 'លើកគោលដៅមួយឱ្យខ្ពស់ជាងកម្រិតដែលមានអារម្មណ៍សុវត្ថិភាព ហើយសរសេរអ្វីដែលនឹងផ្លាស់ប្តូរ។' WHERE module_number = 8 AND language = 'km';
UPDATE learning_module_content SET action_step = 'ដាក់ឈ្មោះមនុស្សម្នាក់ដែលអាចជួយក្តីស្រមៃបច្ចុប្បន្ន ហើយសរសេរថាហេតុអ្វីពួកគេអាចយល់ព្រម។' WHERE module_number = 9 AND language = 'km';
UPDATE learning_module_content SET action_step = 'ក្នុងមួយថ្ងៃ កត់ត្រារាល់ពេលអ្នករអ៊ូ ហើយប្តូរមួយទៅជាសកម្មភាពបន្ទាប់។' WHERE module_number = 10 AND language = 'km';
UPDATE learning_module_content SET action_step = 'ព្រាងសំណើច្បាស់មួយទៅដៃគូ៖ អ្វីដែលអ្នកសុំ ហេតុអ្វីវាជួយពួកគេ និងត្រឹមពេលណា។' WHERE module_number = 11 AND language = 'km';
UPDATE learning_module_content SET action_step = 'សន្យាតូចមួយជាមួយខ្លួនឯងថ្ងៃនេះ ហើយរក្សាវា។' WHERE module_number = 12 AND language = 'km';
UPDATE learning_module_content SET action_step = 'ជ្រើសកិច្ចការសំខាន់បំផុតទាំងបីសម្រាប់ថ្ងៃស្អែកនៅយប់នេះ ដោយដាក់សំខាន់បំផុតមុន។' WHERE module_number = 13 AND language = 'km';
