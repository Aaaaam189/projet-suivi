package com.example.stage_backend.service;

import com.example.stage_backend.dto.*;
import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    @Autowired
    private ProjetRepository projetRepository;

    @Autowired
    private BonCommandeRepository bonCommandeRepository;

    @Autowired
    private NomenclatureRepository nomenclatureRepository;

    @Autowired
    private JalonRepository jalonRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ExpeditionRepository expeditionRepository;

    @Autowired
    private ProductionRepository productionRepository;

    @Autowired
    private ProjetService projetService; // To convert Projet to ProjetDto

    // UPDATED: Enhanced dashboard to use user assignment-based filtering
    public DashboardDto getDashboardStats(User user) {
        System.out.println("=== Getting dashboard stats for user: " + user.getEmail() + " ===");
        System.out.println("User role: " + user.getRole());

        // Route to appropriate dashboard based on role
        switch(user.getRole()) {
            case ROLE_ADMIN:
                return getAdminDashboard();
            case ROLE_CHEF_PROJET:
                return getChefProjetDashboard(user);
            case ROLE_ACHETEUR:
                return getAcheteurDashboard(user);
            case ROLE_RESPONSABLE_PRODUCTION:
                return getProductionDashboard(user);
            case ROLE_LOGISTIQUE:
                return getLogistiqueDashboard(user);
            case ROLE_EMPLOYEE:
                return getEmployeeDashboard(user);
            default:
                return getBasicDashboard();
        }
    }

    private DashboardDto getAdminDashboard() {
        DashboardDto dto = new DashboardDto();

        // System-wide statistics
        dto.setTotalProjets(projetRepository.count());
        dto.setProjetsEnCours(projetRepository.countByStatut(StatutProjet.EN_COURS));
        dto.setProjetsTermines(projetRepository.countByStatut(StatutProjet.TERMINE));
        dto.setProjetsEnRetard((long) projetRepository.findProjetsEnRetard(LocalDateTime.now()).size());

        // All purchase orders
        dto.setTotalBonsCommande(bonCommandeRepository.count());
        dto.setBonsCommandeEnAttente(countBonCommandeByStatut(StatutBonCommande.VALIDE));

        // User statistics
        dto.setTotalUsers(userRepository.count());

        // Financial overview
        dto.setStatutDistribution(projetRepository.countGroupedByStatut());

        // Convert Projet list to ProjetDto list
        List<ProjetDto> projets = projetRepository.findTop5ByOrderByDateCreationDesc().stream()
                .map(projet -> projetService.convertToDto(projet))
                .collect(Collectors.toList());
        dto.setProjetsDerniers(projets);

        dto.setUserRole("ADMIN");
        dto.setFullAccess(true);

        return dto;
    }

    private DashboardDto getChefProjetDashboard(User user) {
        DashboardDto dto = new DashboardDto();

        // Use assignment-based filtering
        List<ProjetDto> userProjects = projetService.getAccessibleProjectsForUser(user);

        dto.setTotalProjets((long) userProjects.size());
        dto.setProjetsEnCours((long) userProjects.stream()
                .filter(p -> p.getStatut() == StatutProjet.EN_COURS)
                .count());
        dto.setProjetsTermines((long) userProjects.stream()
                .filter(p -> p.getStatut() == StatutProjet.TERMINE)
                .count());

        // Jalons to validate for their projects
        List<JalonDto> jalonsAValider = projetService.getJalonsAValiderForUser(user);
        dto.setJalonsAValider((long) jalonsAValider.size());

        // Recent projects
        List<ProjetDto> recentProjects = projetService.getRecentProjectsForUser(user, 5);
        dto.setProjetsDerniers(recentProjects);

        dto.setUserRole("CHEF_PROJET");
        dto.setFullAccess(false);

        return dto;
    }

    // UPDATED: Acheteur dashboard with assignment-based filtering
    private DashboardDto getAcheteurDashboard(User user) {
        DashboardDto dto = new DashboardDto();

        // Use assignment-based filtering for projects
        List<ProjetDto> userProjects = projetService.getAccessibleProjectsForUser(user);
        dto.setTotalProjets((long) userProjects.size());

        // Purchase order focused metrics
        dto.setTotalBonsCommande(bonCommandeRepository.count());
        dto.setBonsCommandeEnAttente(countBonCommandeByStatut(StatutBonCommande.BROUILLON));
        dto.setBonsCommandeEnvoyes(countBonCommandeByStatut(StatutBonCommande.ENVOYE));
        dto.setBonsCommandeRetard((long) bonCommandeRepository.findCommandesEnRetard(LocalDate.now()).size());

        // Nomenclature items to order - simplified
        dto.setArticlesACommander(countNomenclatureByStatut(StatutNomenclature.A_COMMANDER));

        // Recent projects for this user
        List<ProjetDto> recentProjects = projetService.getRecentProjectsForUser(user, 5);
        dto.setProjetsDerniers(recentProjects);

        dto.setUserRole("ACHETEUR");
        dto.setFullAccess(false);

        return dto;
    }

    // UPDATED: Production dashboard with assignment-based filtering
    private DashboardDto getProductionDashboard(User user) {
        DashboardDto dto = new DashboardDto();

        // Use assignment-based filtering for projects
        List<ProjetDto> userProjects = projetService.getAccessibleProjectsForUser(user);
        dto.setTotalProjets((long) userProjects.size());

        // Production focused metrics - simplified
        dto.setProductionsEnCours(countProductionByStatut(StatutProduction.EN_COURS));
        dto.setProductionsTerminees(countProductionByStatut(StatutProduction.TERMINE));
        dto.setProductionsAValider((long) productionRepository.findProductionsAValider().size());

        // Production queue
        dto.setProductionsEnAttente(countProductionByStatut(StatutProduction.NON_DEMARRE));

        // Recent projects for this user
        List<ProjetDto> recentProjects = projetService.getRecentProjectsForUser(user, 5);
        dto.setProjetsDerniers(recentProjects);

        dto.setUserRole("RESPONSABLE_PRODUCTION");
        dto.setFullAccess(false);

        return dto;
    }

    // UPDATED: Logistique dashboard with assignment-based filtering
    private DashboardDto getLogistiqueDashboard(User user) {
        DashboardDto dto = new DashboardDto();

        // Use assignment-based filtering for projects
        List<ProjetDto> userProjects = projetService.getAccessibleProjectsForUser(user);
        dto.setTotalProjets((long) userProjects.size());

        // Shipping focused metrics - simplified
        dto.setExpeditionsEnPreparation(countExpeditionByStatut(StatutExpedition.EN_PREPARATION));
        dto.setExpeditionsExpediees(countExpeditionByStatut(StatutExpedition.EXPEDIEE));
        dto.setExpeditionsLivrees(countExpeditionByStatut(StatutExpedition.LIVREE));
        dto.setExpeditionsRetard((long) expeditionRepository.findExpeditionsEnRetard(LocalDateTime.now()).size());

        // Recent projects for this user
        List<ProjetDto> recentProjects = projetService.getRecentProjectsForUser(user, 5);
        dto.setProjetsDerniers(recentProjects);

        dto.setUserRole("LOGISTIQUE");
        dto.setFullAccess(false);

        return dto;
    }

    private DashboardDto getEmployeeDashboard(User user) {
        DashboardDto dto = new DashboardDto();

        // Very limited view - only assigned tasks and notifications
        dto.setNotificationsNonLues(countUnreadNotifications(user.getId()));
        dto.setTachesAssignees(0L); // Implement later if needed

        // Employees don't see projects in their dashboard
        dto.setTotalProjets(0L);
        dto.setProjetsEnCours(0L);
        dto.setProjetsTermines(0L);

        dto.setUserRole("EMPLOYEE");
        dto.setFullAccess(false);
        dto.setReadOnly(true);

        return dto;
    }

    private DashboardDto getBasicDashboard() {
        DashboardDto dto = new DashboardDto();
        dto.setUserRole("NONE");
        dto.setFullAccess(false);
        dto.setReadOnly(true);
        return dto;
    }

    // Helper methods for counting
    private Long countBonCommandeByStatut(StatutBonCommande statut) {
        return (long) bonCommandeRepository.findByStatut(statut).size();
    }

    private Long countNomenclatureByStatut(StatutNomenclature statut) {
        return (long) nomenclatureRepository.findByProjetIdAndStatut(null, statut).size();
    }

    private Long countProductionByStatut(StatutProduction statut) {
        return (long) productionRepository.findByStatut(statut).size();
    }

    private Long countExpeditionByStatut(StatutExpedition statut) {
        return (long) expeditionRepository.findByStatut(statut).size();
    }

    private Long countUnreadNotifications(Long userId) {
        return (long) notificationRepository.findByDestinataireIdAndLuFalse(userId).size();
    }

    private List<Projet> findProjetsByChefAndStatut(Long chefId, StatutProjet statut) {
        return projetRepository.findByChefProjetId(chefId).stream()
                .filter(p -> p.getStatut() == statut)
                .collect(Collectors.toList());
    }

    private List<ProjetDto> findTop5ProjetsByChefProjet(Long chefId) {
        return projetRepository.findByChefProjetId(chefId).stream()
                .limit(5)
                .map(projet -> projetService.convertToDto(projet))
                .collect(Collectors.toList());
    }

    private ProjetDto convertToProjetDto(Projet projet) {
        ProjetDto dto = new ProjetDto();
        dto.setId(projet.getId());
        dto.setReferenceProjet(projet.getReferenceProjet());
        dto.setNomProjet(projet.getNomProjet());
        dto.setDescription(projet.getDescription());
        dto.setStatut(projet.getStatut());
        dto.setDateCreation(projet.getDateCreation());
        dto.setDateDebutPrevue(projet.getDateDebutPrevue());
        dto.setDateFinPrevue(projet.getDateFinPrevue());
        dto.setDateFinReelle(projet.getDateFinReelle());

        // Calculate progression percentage
        int progression = calculateProgression(projet);
        dto.setProgressionPourcentage(progression);

        if (projet.getChefProjet() != null) {
            dto.setChefProjetId(projet.getChefProjet().getId());
            dto.setChefProjetNom(projet.getChefProjet().getFirstname() + " " +
                    projet.getChefProjet().getLastname());
        }

        if (projet.getClient() != null) {
            dto.setClientId(projet.getClient().getId());
            dto.setClientNom(projet.getClient().getNom());
        }

        // Count documents and purchase orders
        dto.setNombreDocuments(projet.getDocuments() != null ? projet.getDocuments().size() : 0);
        dto.setNombreBonsCommande(projet.getBonsCommande() != null ? projet.getBonsCommande().size() : 0);

        return dto;
    }

    private JalonDto convertToJalonDto(Jalon jalon) {
        JalonDto dto = new JalonDto();
        dto.setId(jalon.getId());
        dto.setProjetId(jalon.getProjet() != null ? jalon.getProjet().getId() : null);
        dto.setType(jalon.getType());
        dto.setNom(jalon.getNom());
        dto.setDescription(jalon.getDescription());
        dto.setOrdre(jalon.getOrdre());
        dto.setStatut(jalon.getStatut());
        dto.setDateDebut(jalon.getDateDebut());
        dto.setDateFin(jalon.getDateFin());
        dto.setDateValidation(jalon.getDateValidation());

        if (jalon.getValidePar() != null) {
            dto.setValideParNom(jalon.getValidePar().getFirstname() + " " +
                    jalon.getValidePar().getLastname());
        }

        dto.setCommentaires(jalon.getCommentaires());

        return dto;
    }

    private BonCommandeDto convertToBonCommandeDto(BonCommande bonCommande) {
        BonCommandeDto dto = new BonCommandeDto();
        dto.setId(bonCommande.getId());
        dto.setNumeroBon(bonCommande.getNumeroBon());
        dto.setDateCreation(bonCommande.getDateCreation());
        dto.setDateCommande(bonCommande.getDateCommande());
        dto.setDateLivraisonPrevue(bonCommande.getDateLivraisonPrevue());
        dto.setMontantTotal(bonCommande.getMontantTotal());
        dto.setStatut(bonCommande.getStatut());
        dto.setNotes(bonCommande.getNotes());
        dto.setFichierPdf(bonCommande.getFichierPdf());

        if (bonCommande.getProjet() != null) {
            dto.setProjetId(bonCommande.getProjet().getId());
            dto.setProjetReference(bonCommande.getProjet().getReferenceProjet());
        }

        if (bonCommande.getFournisseur() != null) {
            dto.setFournisseurId(bonCommande.getFournisseur().getId());
            dto.setFournisseurNom(bonCommande.getFournisseur().getNom());
        }

        if (bonCommande.getCreePar() != null) {
            dto.setCreeParNom(bonCommande.getCreePar().getFirstname() + " " +
                    bonCommande.getCreePar().getLastname());
        }

        return dto;
    }

    private NotificationDto convertToNotificationDto(Notification notification) {
        NotificationDto dto = new NotificationDto();
        dto.setId(notification.getId());
        dto.setTitre(notification.getTitre());
        dto.setMessage(notification.getMessage());
        dto.setType(notification.getType());
        dto.setLu(notification.isLu());
        dto.setDateCreation(notification.getDateCreation());
        dto.setDateLecture(notification.getDateLecture());

        if (notification.getProjet() != null) {
            dto.setProjetId(notification.getProjet().getId());
            dto.setProjetReference(notification.getProjet().getReferenceProjet());
        }

        dto.setLienAction(notification.getLienAction());

        return dto;
    }

    private int calculateProgression(Projet projet) {
        if (projet.getJalons() == null || projet.getJalons().isEmpty()) {
            return 0;
        }

        long totalJalons = projet.getJalons().size();
        long jalonsCompletes = projet.getJalons().stream()
                .filter(j -> j.getStatut() == StatutJalon.TERMINE ||
                        j.getStatut() == StatutJalon.VALIDE)
                .count();

        return (int) ((jalonsCompletes * 100) / totalJalons);
    }
}