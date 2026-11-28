package com.visionmapping.util;

import com.visionmapping.entity.enums.ObstacleType;
import java.util.EnumMap;
import java.util.Map;

/**
 * V38 (D-38-6): who could help with each obstacle type, one list for the
 * obstacle form, the AI helpers and reports. Also the names of the nine helper
 * categories (D-38-7). English, then the Khmer draft for the reviewer.
 */
public final class HelperCategories {

    private static final Map<ObstacleType, String[]> LABELS = new EnumMap<>(ObstacleType.class);

    static {
        LABELS.put(ObstacleType.KNOWLEDGE, new String[] {"Mentor / Expert / Book / Course", "អ្នកណែនាំ / អ្នកជំនាញ / សៀវភៅ / វគ្គសិក្សា"});
        LABELS.put(ObstacleType.SKILL, new String[] {"Technical expert or trainer", "អ្នកជំនាញបច្ចេកទេស ឬគ្រូបង្វឹក"});
        LABELS.put(ObstacleType.TIME, new String[] {"Delegate / Assistant", "អ្នកតំណាង / ជំនួយការ"});
        LABELS.put(ObstacleType.MONEY, new String[] {"Financial partner or sponsor", "ដៃគូហិរញ្ញវត្ថុ ឬអ្នកឧបត្ថម្ភ"});
        LABELS.put(ObstacleType.MOTIVATION, new String[] {"Accountability partner", "ដៃគូទទួលខុសត្រូវ"});
        LABELS.put(ObstacleType.PARTNER, new String[] {"Partner", "ដៃគូ"});
        LABELS.put(ObstacleType.SYSTEM, new String[] {"Tool / Process / Rule / Access", "ឧបករណ៍ / ដំណើរការ / ច្បាប់ / សិទ្ធិចូលប្រើ"});
        LABELS.put(ObstacleType.DECISION, new String[] {"Advisor", "អ្នកប្រឹក្សា"});
        LABELS.put(ObstacleType.OTHER, new String[] {"Other", "ផ្សេងៗ"});
    }

    private HelperCategories() {
    }

    /** The English label for the type. */
    public static String label(ObstacleType type) {
        return LABELS.get(type)[0];
    }

    /** The label in Khmer when asked for, else English. */
    public static String label(ObstacleType type, boolean khmer) {
        return LABELS.get(type)[khmer ? 1 : 0];
    }
}
