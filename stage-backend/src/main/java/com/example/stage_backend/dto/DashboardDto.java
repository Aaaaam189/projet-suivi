package com.example.stage_backend.dto;

import com.example.stage_backend.model.StatutProjet;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DashboardDto {
    private Long totalProjets;
    private Long projetsEnCours;
    private Long projetsTermines;
    private Long projetsEnRetard;
    private Long totalBonsCommande;
    private Long bonsCommandeEnAttente;
    private Long bonsCommandeEnvoyes;
    private Long bonsCommandeRetard;
    private Long articlesACommander;
    private Long productionsEnCours;
    private Long productionsTerminees;
    private Long productionsAValider;
    private Long productionsEnAttente;
    private Double progressionMoyenne;
    private Long expeditionsEnPreparation;
    private Long expeditionsExpediees;
    private Long expeditionsLivrees;
    private Long expeditionsRetard;
    private Long jalonsAValider;
    private Long totalUsers;
    private Long notificationsNonLues;
    private Long tachesAssignees;
    private List<ProjetDto> projetsDerniers;
    private List<BonCommandeDto> derniersBonsCommande;
    private List<ExpeditionDto> dernieresExpeditions;
    private Map<StatutProjet, Long> statutDistribution;
    private String userRole;
    private boolean fullAccess;
    private boolean readOnly;
}