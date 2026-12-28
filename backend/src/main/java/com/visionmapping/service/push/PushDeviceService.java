package com.visionmapping.service.push;

import com.visionmapping.dto.request.PushDeviceRequest;
import com.visionmapping.dto.response.ReminderDevicesResponse;
import com.visionmapping.dto.response.ReminderDevicesResponse.Device;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.PushDevice;
import com.visionmapping.entity.enums.ReminderPlace;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.PushDeviceRepository;
import com.visionmapping.service.reminder.ReminderHistory;
import com.visionmapping.util.UserScope;
import java.security.GeneralSecurityException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** V87 (FR-87-17 to FR-87-23): the signed-in person's own devices. */
@Service
@Transactional
@RequiredArgsConstructor
public class PushDeviceService {

    static final int MAX_DEVICES = 10;

    private final PushDeviceRepository devices;
    private final WebPushKeys keys;
    private final UserScope userScope;
    private final ReminderHistory history;

    @Transactional(readOnly = true)
    public ReminderDevicesResponse list() {
        return response(userScope.currentUser());
    }

    /** The person pressed Turn on, so reminders go to the device too; an address they had keeps working. */
    public ReminderDevicesResponse add(PushDeviceRequest request) {
        AppUser user = userScope.currentUser();
        if (!keys.isConfigured()) {
            throw new BusinessRuleException("Notifications are not set up on this server yet.");
        }
        if (!PushServices.known(request.endpoint()) || !readable(request)) {
            throw new BusinessRuleException("This browser's notification address was not accepted.");
        }
        // The same browser again, or another person who used it before.
        devices.deleteByAddress(request.endpoint());
        if (request.replaces() != null) {
            // V118 (FR-118-20): turned on again; the row that stopped goes. Somebody else's id removes nothing.
            devices.deleteOwn(request.replaces(), user.getId());
        }
        if (devices.countByUser_IdAndStoppedAtIsNull(user.getId()) >= MAX_DEVICES) {
            throw new BusinessRuleException("You can have up to 10 devices. Remove one first.");
        }
        devices.save(PushDevice.builder().user(user).endpoint(request.endpoint()).p256dh(request.p256dh()).auth(request.auth())
                .label(request.label().trim()).build());
        if (user.getReminderPlace() == ReminderPlace.EMAIL) {
            user.setReminderPlace(ReminderPlace.BOTH);
        }
        return response(user);
    }

    public ReminderDevicesResponse remove(Long id) {
        AppUser user = userScope.currentUser();
        if (devices.deleteOwn(id, user.getId()) == 0) {
            throw new ResourceNotFoundException("That device is not in your list.");
        }
        return response(user);
    }

    private ReminderDevicesResponse response(AppUser user) {
        List<Device> own = devices.findByUser_IdOrderByCreatedAtAscIdAsc(user.getId()).stream()
                .map(device -> new Device(device.getId(), device.getLabel(), device.getCreatedAt(), device.getStoppedAt())).toList();
        boolean nowhere = user.isAnyReminderOn() && !user.getReminderPlace().email() && (own.stream().allMatch(device -> device.stoppedAt() != null) || !keys.isConfigured());
        return new ReminderDevicesResponse(keys.isConfigured(), keys.publicKey(), user.getReminderPlace().name(), nowhere, own,
                history.notArriving(user));
    }

    private static boolean readable(PushDeviceRequest request) {
        try {
            WebPushCrypto.publicKey(WebPushCrypto.fromBase64(request.p256dh()));
            return WebPushCrypto.fromBase64(request.auth()).length == WebPushCrypto.AUTH_BYTES;
        } catch (GeneralSecurityException | IllegalArgumentException exception) {
            return false;
        }
    }
}
