package com.example.stage_backend.dto;

import com.example.stage_backend.model.TypeJalon;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MilestoneProgressDto {
    private Long projetId;
    private String projetNom;
    private TypeJalon currentMilestone;
    private String currentMilestoneName;
    private Integer currentMilestoneOrder;
    private Integer totalMilestones;
    private Integer completedMilestones;
    private Integer progressPercentage;
    private boolean blocked;

    // Getters and setters
    public Long getProjetId() { return projetId; }
    public void setProjetId(Long projetId) { this.projetId = projetId; }

    public String getProjetNom() { return projetNom; }
    public void setProjetNom(String projetNom) { this.projetNom = projetNom; }

    public TypeJalon getCurrentMilestone() { return currentMilestone; }
    public void setCurrentMilestone(TypeJalon currentMilestone) { this.currentMilestone = currentMilestone; }

    public String getCurrentMilestoneName() { return currentMilestoneName; }
    public void setCurrentMilestoneName(String currentMilestoneName) { this.currentMilestoneName = currentMilestoneName; }

    public Integer getCurrentMilestoneOrder() { return currentMilestoneOrder; }
    public void setCurrentMilestoneOrder(Integer currentMilestoneOrder) { this.currentMilestoneOrder = currentMilestoneOrder; }

    public Integer getTotalMilestones() { return totalMilestones; }
    public void setTotalMilestones(Integer totalMilestones) { this.totalMilestones = totalMilestones; }

    public Integer getCompletedMilestones() { return completedMilestones; }
    public void setCompletedMilestones(Integer completedMilestones) { this.completedMilestones = completedMilestones; }

    public Integer getProgressPercentage() { return progressPercentage; }
    public void setProgressPercentage(Integer progressPercentage) { this.progressPercentage = progressPercentage; }

    public boolean isBlocked() { return blocked; }
    public void setBlocked(boolean blocked) { this.blocked = blocked; }
}
