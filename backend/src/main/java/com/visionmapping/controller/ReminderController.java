package com.visionmapping.controller;

import com.visionmapping.dto.request.PushDeviceRequest;
import com.visionmapping.dto.response.ReminderDevicesResponse;
import com.visionmapping.dto.response.ReminderExampleResponse;
import com.visionmapping.service.push.PushDeviceService;
import com.visionmapping.service.reminder.ReminderExample;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(value = ApiPaths.V1 + "/reminders", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Reminders", description = "Devices that show my reminders, and an example message")
public class ReminderController {

    private final PushDeviceService devices;
    private final ReminderExample example;

    @Operation(summary = "See tomorrow's morning message as it would look now", description = "Nothing is sent.")
    @GetMapping("/example")
    public ResponseEntity<ReminderExampleResponse> example() {
        return ResponseEntity.ok(example.tomorrow());
    }

    @Operation(summary = "List my devices for notifications")
    @GetMapping("/devices")
    public ResponseEntity<ReminderDevicesResponse> devices() {
        return ResponseEntity.ok(devices.list());
    }

    @Operation(summary = "Turn on notifications on this device")
    @PostMapping(value = "/devices", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ReminderDevicesResponse> addDevice(@Valid @RequestBody PushDeviceRequest request) {
        return ResponseEntity.ok(devices.add(request));
    }

    @Operation(summary = "Remove a device")
    @DeleteMapping("/devices/{id}")
    public ResponseEntity<ReminderDevicesResponse> removeDevice(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(devices.remove(id));
    }
}
