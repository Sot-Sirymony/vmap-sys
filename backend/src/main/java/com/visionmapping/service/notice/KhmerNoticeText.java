package com.visionmapping.service.notice;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/**
 * V114 (FR-114-15): the account notices in Khmer, saying the same as the English ones in {@link AccountNoticeMailer}
 * (BR-114-5). Drafts until a Khmer reader has checked them (docs/km-review-v114.csv).
 */
final class KhmerNoticeText {

    private static final List<String> MONTHS = List.of("មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា",
            "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ");

    /** What TWO_FACTOR_CHANGED can say (TwoFactorService, TwoFactorAdminService). */
    static final Map<String, String> TWO_FACTOR_CHANGES = Map.of(
            "turned on with an authenticator app", "ត្រូវបានបើកដោយប្រើកម្មវិធីផ្ទៀងផ្ទាត់",
            "switched to an authenticator app", "ត្រូវបានប្តូរទៅកម្មវិធីផ្ទៀងផ្ទាត់",
            "turned on with email codes", "ត្រូវបានបើកដោយប្រើលេខកូដតាមអ៊ីមែល",
            "switched to email codes", "ត្រូវបានប្តូរទៅលេខកូដតាមអ៊ីមែល",
            "set up on a new authenticator app", "ត្រូវបានរៀបចំលើកម្មវិធីផ្ទៀងផ្ទាត់ថ្មី",
            "given new recovery codes", "ទទួលបានលេខកូដសង្គ្រោះថ្មី",
            "turned off", "ត្រូវបានបិទ",
            "reset by an administrator", "ត្រូវបានកំណត់ឡើងវិញដោយអ្នកគ្រប់គ្រង");

    private KhmerNoticeText() {
    }

    static String subject(AccountNotice.Kind kind) {
        return switch (kind) {
            case PASSWORD_CHANGED -> "ពាក្យសម្ងាត់ Vision Map របស់អ្នកត្រូវបានប្តូរ";
            case DATA_EXPORTED -> "ទិន្នន័យ Vision Map របស់អ្នកត្រូវបានទាញយក";
            case REMINDER_EMAIL_CHANGED -> "អ៊ីមែលរំលឹក Vision Map របស់អ្នកត្រូវបានប្តូរ";
            case ACCOUNT_DELETED -> "គណនី Vision Map របស់អ្នកត្រូវបានលុប";
            case RECOVERY_CODE_USED -> "លេខកូដសង្គ្រោះ Vision Map របស់អ្នកត្រូវបានប្រើ";
            case TWO_FACTOR_CHANGED -> "ការចូលប្រើពីរជំហាន Vision Map របស់អ្នកត្រូវបានផ្លាស់ប្តូរ";
            case ROLE_CHANGED -> "តួនាទី Vision Map របស់អ្នកត្រូវបានប្តូរ";
            case ACCOUNT_BLOCKED -> "គណនី Vision Map របស់អ្នកត្រូវបានបិទ";
            case ACCOUNT_UNBLOCKED -> "គណនី Vision Map របស់អ្នកត្រូវបានបើកវិញ";
            case ROLE_UPDATED -> "សិទ្ធិនៃតួនាទី Vision Map របស់អ្នកត្រូវបានផ្លាស់ប្តូរ";
            case ACCOUNT_DELETED_BY_ADMIN -> "គណនី Vision Map របស់អ្នកត្រូវបានលុបដោយអ្នកគ្រប់គ្រងកម្មវិធី";
            case BIOMETRIC_DEVICE_ADDED -> "គណនី Vision Map របស់អ្នកមានឧបករណ៍ស្នាមម្រាមដៃ ឬផ្ទៃមុខថ្មី";
            case BIOMETRIC_DEVICE_REMOVED -> "ឧបករណ៍ស្នាមម្រាមដៃ ឬផ្ទៃមុខ Vision Map របស់អ្នកត្រូវបានដកចេញ";
            case BIOMETRIC_KEY_SUSPECT -> "ការចូល Vision Map ដោយស្នាមម្រាមដៃ ឬផ្ទៃមុខត្រូវបានបដិសេធ";
            case BIOMETRIC_DEVICES_REMOVED_BY_ADMIN -> "ឧបករណ៍ស្នាមម្រាមដៃ ឬផ្ទៃមុខ Vision Map របស់អ្នកត្រូវបានដកចេញទាំងអស់";
            case BEHAVIOUR_SESSION_ENDED -> "ការចូលប្រើ Vision Map របស់អ្នកត្រូវបានបញ្ចប់";
        };
    }

    static String body(AccountNotice notice) {
        String detail = notice.detail();
        String what = switch (notice.kind()) {
            case PASSWORD_CHANGED -> "ពាក្យសម្ងាត់នៃគណនី Vision Map របស់អ្នកត្រូវបានប្តូរ" + (detail == null ? ""
                    : "។ ឧបករណ៍ស្នាមម្រាមដៃ ឬផ្ទៃមុខ " + detail + " របស់អ្នកនៅតែដំណើរការ សូមពិនិត្យនៅ ការកំណត់ សុវត្ថិភាព");
            case DATA_EXPORTED -> "ទិន្នន័យទាំងអស់ក្នុងគណនី Vision Map របស់អ្នកត្រូវបានទាញយក";
            case REMINDER_EMAIL_CHANGED -> "ការរំលឹក Vision Map របស់អ្នកឥឡូវផ្ញើទៅ " + detail;
            case ACCOUNT_DELETED -> "គណនី Vision Map របស់អ្នក និងទិន្នន័យទាំងអស់របស់វាត្រូវបានលុប";
            case RECOVERY_CODE_USED -> "លេខកូដសង្គ្រោះមួយត្រូវបានប្រើដើម្បីចូលគណនី Vision Map របស់អ្នក"
                    + (detail == null ? "" : " (នៅសល់ " + detail + ")");
            case TWO_FACTOR_CHANGED -> "ការចូលប្រើពីរជំហាននៃគណនី Vision Map របស់អ្នក" + twoFactorChange(detail);
            case ROLE_CHANGED -> "អ្នកគ្រប់គ្រងកម្មវិធីបានប្តូរតួនាទី Vision Map របស់អ្នកទៅ " + detail;
            case ACCOUNT_BLOCKED -> "អ្នកគ្រប់គ្រងកម្មវិធីបានបិទគណនី Vision Map របស់អ្នក";
            case ACCOUNT_UNBLOCKED -> "អ្នកគ្រប់គ្រងកម្មវិធីបានបើកគណនី Vision Map របស់អ្នកវិញ។ អ្នកអាចចូលប្រើម្តងទៀតបាន";
            case ROLE_UPDATED -> "អ្នកគ្រប់គ្រងកម្មវិធីបានផ្លាស់ប្តូរអ្វីដែលតួនាទី Vision Map របស់អ្នក (" + detail + ") អនុញ្ញាត";
            case ACCOUNT_DELETED_BY_ADMIN -> "អ្នកគ្រប់គ្រងកម្មវិធីបានលុបគណនី Vision Map របស់អ្នក និងទិន្នន័យរបស់វាជាអចិន្ត្រៃយ៍";
            case BIOMETRIC_DEVICE_ADDED -> "ឧបករណ៍ «" + detail + "» ឥឡូវអាចចូលគណនី Vision Map របស់អ្នកដោយស្នាមម្រាមដៃ ឬផ្ទៃមុខ";
            case BIOMETRIC_DEVICE_REMOVED -> "ឧបករណ៍ «" + detail + "» លែងអាចចូលគណនី Vision Map របស់អ្នកទៀតហើយ";
            case BIOMETRIC_KEY_SUSPECT -> "ការចូលដោយស្នាមម្រាមដៃ ឬផ្ទៃមុខពីឧបករណ៍ «" + detail
                    + "» ត្រូវបានបដិសេធ ព្រោះឧបករណ៍នេះអាចត្រូវបានចម្លង។ សូមដកវាចេញនៅ ការកំណត់ សុវត្ថិភាព ហើយបន្ថែមវាម្តងទៀត";
            case BIOMETRIC_DEVICES_REMOVED_BY_ADMIN -> "អ្នកគ្រប់គ្រងកម្មវិធីបានដកឧបករណ៍ស្នាមម្រាមដៃ ឬផ្ទៃមុខ " + detail
                    + " របស់អ្នកចេញ។ អ្នកនៅតែអាចចូលដោយពាក្យសម្ងាត់ ឬ Google";
            case BEHAVIOUR_SESSION_ENDED -> "ការចូលប្រើគណនី Vision Map របស់អ្នកមួយត្រូវបានបញ្ចប់ បន្ទាប់ពីវាយលេខកូដខុសប្រាំដង "
                    + "ពេលការពិនិត្យឥរិយាបថសុំផ្ទៀងផ្ទាត់ថាជាអ្នក";
        };
        String when = when(notice);
        if (notice.kind().byAdmin()) {
            String next = switch (notice.kind()) {
                case ACCOUNT_BLOCKED -> "អ្នកមិនអាចចូលប្រើបានទេ រហូតដល់វាត្រូវបានបើកវិញ។ ប្រសិនបើអ្នកគិតថានេះជាកំហុស "
                        + "សូមទាក់ទងអ្នកគ្រប់គ្រងកម្មវិធីរបស់អ្នក។";
                case ACCOUNT_DELETED_BY_ADMIN -> "មិនអាចត្រឡប់វិញបានទេ។ ប្រសិនបើអ្នកមានសំណួរ សូមទាក់ទងអ្នកគ្រប់គ្រងកម្មវិធីរបស់អ្នក។";
                default -> "ប្រសិនបើអ្នកមិនបានរំពឹងរឿងនេះទេ សូមទាក់ទងអ្នកគ្រប់គ្រងកម្មវិធីរបស់អ្នក។";
            };
            return """
                    សួស្តី %s

                    %s។
                    ពេលវេលា៖ %s

                    %s
                    """.formatted(notice.fullName(), what, when, next);
        }
        String advice = notice.kind() == AccountNotice.Kind.ACCOUNT_DELETED
                ? "ប្រសិនបើមិនមែនជាអ្នកទេ សូមទាក់ទងគ្រូបង្វឹក ឬអ្នកគ្រប់គ្រងរបស់អ្នកភ្លាមៗ។"
                : "ប្រសិនបើមិនមែនជាអ្នកទេ សូមប្តូរពាក្យសម្ងាត់របស់អ្នកភ្លាមៗ។";
        return """
                សួស្តី %s

                %s។
                ពេលវេលា៖ %s
                ពី៖ %s

                %s
                """.formatted(notice.fullName(), what, when, browser(notice.browser()), advice);
    }

    private static String twoFactorChange(@Nullable String detail) {
        return detail == null ? "ត្រូវបានផ្លាស់ប្តូរ" : TWO_FACTOR_CHANGES.getOrDefault(detail, "ត្រូវបានផ្លាស់ប្តូរ");
    }

    /** The names of browsers and systems stay as they are; "an unknown browser" is a sentence of ours. */
    private static String browser(String browser) {
        return switch (browser) {
            case "an unknown browser" -> "កម្មវិធីរុករកដែលមិនស្គាល់";
            case "a browser" -> "កម្មវិធីរុករកមួយ";
            default -> browser.replace("a browser on ", "កម្មវិធីរុករកមួយ លើ ").replace(" on ", " លើ ");
        };
    }

    private static String when(AccountNotice notice) {
        ZonedDateTime at = notice.at().atZone(AccountNoticeMailer.zone(notice.timeZone()));
        return "%d %s %d ម៉ោង %02d:%02d (%s)".formatted(at.getDayOfMonth(), MONTHS.get(at.getMonthValue() - 1), at.getYear(),
                at.getHour(), at.getMinute(), notice.timeZone());
    }
}
