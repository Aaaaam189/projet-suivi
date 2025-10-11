package com.example.stage_backend.dto;

import com.example.stage_backend.model.TypeJalon;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MilestoneAssignmentDto {
    private TypeJalon milestoneType;
    private Long assignedUserId;
    private LocalDateTime dueDate;
}
