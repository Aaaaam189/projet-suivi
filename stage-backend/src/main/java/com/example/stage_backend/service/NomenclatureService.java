package com.example.stage_backend.service;

import com.example.stage_backend.dto.NomenclatureDto;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.io.InputStream;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.usermodel.DateUtil;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class NomenclatureService {

    @Autowired
    private NomenclatureRepository nomenclatureRepository;

    @Autowired
    private ProjetRepository projetRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HistoriqueProjetService historiqueService;

    @Autowired
    private NotificationService notificationService;

    public NomenclatureDto createNomenclature(NomenclatureDto dto, User user) {
        Projet projet = projetRepository.findById(dto.getProjetId())
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé"));

        Nomenclature nomenclature = new Nomenclature();
        nomenclature.setProjet(projet);
        nomenclature.setReference(dto.getReference());
        nomenclature.setDesignation(dto.getDesignation());
        nomenclature.setQuantite(dto.getQuantite());
        nomenclature.setUnite(dto.getUnite());
        nomenclature.setPrixUnitaire(dto.getPrixUnitaire());
        nomenclature.setFournisseurPrevu(dto.getFournisseurPrevu());
        nomenclature.setSpecifications(dto.getSpecifications());
        nomenclature.setStatut(StatutNomenclature.A_COMMANDER);

        nomenclature = nomenclatureRepository.save(nomenclature);

        // Ajouter à l'historique
        historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                "Ajout d'article à la nomenclature : " + nomenclature.getReference(),
                user, null, null);

        return convertToDto(nomenclature);
    }

    public List<NomenclatureDto> getNomenclaturesByProjet(Long projetId) {
        return nomenclatureRepository.findByProjetId(projetId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public NomenclatureDto getNomenclature(Long id) {
        Nomenclature nomenclature = nomenclatureRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Nomenclature non trouvée"));
        return convertToDto(nomenclature);
    }

    public NomenclatureDto updateNomenclature(Long id, NomenclatureDto dto, User user) {
        Nomenclature nomenclature = nomenclatureRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Nomenclature non trouvée"));

        if (dto.getDesignation() != null) nomenclature.setDesignation(dto.getDesignation());
        if (dto.getQuantite() != null) nomenclature.setQuantite(dto.getQuantite());
        if (dto.getUnite() != null) nomenclature.setUnite(dto.getUnite());
        if (dto.getPrixUnitaire() != null) nomenclature.setPrixUnitaire(dto.getPrixUnitaire());
        if (dto.getFournisseurPrevu() != null) nomenclature.setFournisseurPrevu(dto.getFournisseurPrevu());
        if (dto.getSpecifications() != null) nomenclature.setSpecifications(dto.getSpecifications());
        if (dto.getStatut() != null) nomenclature.setStatut(dto.getStatut());

        nomenclature = nomenclatureRepository.save(nomenclature);

        historiqueService.ajouterHistorique(nomenclature.getProjet(), TypeAction.MODIFICATION,
                "Modification de l'article : " + nomenclature.getReference(),
                user, null, null);

        return convertToDto(nomenclature);
    }

    public void deleteNomenclature(Long id, User user) {
        Nomenclature nomenclature = nomenclatureRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Nomenclature non trouvée"));

        if (nomenclature.getBonCommande() != null) {
            throw new RuntimeException("Impossible de supprimer cet article car il est lié à un bon de commande");
        }

        Projet projet = nomenclature.getProjet();
        String reference = nomenclature.getReference();

        nomenclatureRepository.deleteById(id);

        historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                "Suppression de l'article : " + reference,
                user, null, null);
    }

    public List<NomenclatureDto> getNomenclaturesNonCommandees(Long projetId) {
        return nomenclatureRepository.findNonCommandees(projetId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    // New methods for user-based access
    public List<NomenclatureDto> getNomenclaturesByProjet(Long projetId, User user) {
        // Check access
        if (!canUserViewNomenclatures(projetId, user)) {
            throw new RuntimeException("Access denied");
        }
        return getNomenclaturesByProjet(projetId);
    }

    public NomenclatureDto getNomenclature(Long id, User user) {
        Nomenclature nomenclature = nomenclatureRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Nomenclature non trouvée"));

        if (!canUserViewNomenclature(id, user)) {
            throw new RuntimeException("Access denied");
        }

        return convertToDto(nomenclature);
    }

    public List<NomenclatureDto> getNomenclaturesNonCommandees(Long projetId, User user) {
        // Check access
        if (!canUserViewNomenclatures(projetId, user)) {
            throw new RuntimeException("Access denied");
        }
        return getNomenclaturesNonCommandees(projetId);
    }

    // Access control methods
    public boolean canUserViewNomenclatures(Long projetId, User user) {
        if (user.getRole() == Role.ROLE_ADMIN) return true;

        Projet projet = projetRepository.findById(projetId).orElse(null);
        if (projet == null) return false;

        if (user.getRole() == Role.ROLE_CHEF_PROJET &&
                projet.getChefProjet() != null &&
                projet.getChefProjet().getId().equals(user.getId())) {
            return true;
        }

        if (user.getRole() == Role.ROLE_ACHETEUR) {
            return true;
        }

        return false;
    }

    public boolean canUserViewNomenclature(Long nomenclatureId, User user) {
        if (user.getRole() == Role.ROLE_ADMIN) return true;

        Nomenclature nomenclature = nomenclatureRepository.findById(nomenclatureId).orElse(null);
        if (nomenclature == null) return false;

        return canUserViewNomenclatures(nomenclature.getProjet().getId(), user);
    }

    private NomenclatureDto convertToDto(Nomenclature nomenclature) {
        NomenclatureDto dto = new NomenclatureDto();
        dto.setId(nomenclature.getId());
        dto.setProjetId(nomenclature.getProjet().getId());
        dto.setReference(nomenclature.getReference());
        dto.setDesignation(nomenclature.getDesignation());
        dto.setQuantite(nomenclature.getQuantite());
        dto.setUnite(nomenclature.getUnite());
        dto.setPrixUnitaire(nomenclature.getPrixUnitaire());
        dto.setFournisseurPrevu(nomenclature.getFournisseurPrevu());
        dto.setSpecifications(nomenclature.getSpecifications());
        dto.setStatut(nomenclature.getStatut());
        dto.setQuantiteRecue(nomenclature.getQuantiteRecue());

        if (nomenclature.getBonCommande() != null) {
            dto.setBonCommandeId(nomenclature.getBonCommande().getId());
        }

        return dto;
    }

    public List<NomenclatureDto> importFromExcel(Long projetId, MultipartFile file, User user) throws IOException {
        Projet projet = projetRepository.findById(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé"));

        List<Nomenclature> nomenclatures = new ArrayList<>();
        try (InputStream inputStream = file.getInputStream();
             Workbook workbook = WorkbookFactory.create(inputStream)) {

            Sheet sheet = workbook.getSheetAt(0);
            Iterator<Row> rowIterator = sheet.iterator();
            if (rowIterator.hasNext()) rowIterator.next(); // skip header

            while (rowIterator.hasNext()) {
                Row row = rowIterator.next();
                if (row.getCell(0) != null && !row.getCell(0).toString().trim().isEmpty()) {
                    Nomenclature nomenclature = new Nomenclature();
                    nomenclature.setProjet(projet);
                    nomenclature.setReference(getCellValueAsString(row.getCell(0)));
                    nomenclature.setDesignation(getCellValueAsString(row.getCell(1)));
                    Cell quantiteCell = row.getCell(2);
                    if (quantiteCell != null) nomenclature.setQuantite((int) quantiteCell.getNumericCellValue());
                    nomenclature.setUnite(getCellValueAsString(row.getCell(3)));
                    Cell prixCell = row.getCell(4);
                    if (prixCell != null) nomenclature.setPrixUnitaire(BigDecimal.valueOf(prixCell.getNumericCellValue()));
                    nomenclature.setFournisseurPrevu(getCellValueAsString(row.getCell(5)));
                    nomenclature.setSpecifications(getCellValueAsString(row.getCell(6)));
                    nomenclature.setStatut(StatutNomenclature.A_COMMANDER);
                    nomenclatures.add(nomenclature);
                }
            }
        }

        nomenclatures = nomenclatureRepository.saveAll(nomenclatures);

        historiqueService.ajouterHistorique(projet, TypeAction.IMPORT,
                "Import Excel de " + nomenclatures.size() + " articles",
                user, null, "Fichier: " + file.getOriginalFilename());

        if (projet.getChefProjet() != null && !projet.getChefProjet().getId().equals(user.getId())) {
            notificationService.creerNotification(projet.getChefProjet(),
                    "Import nomenclature",
                    nomenclatures.size() + " articles importés pour le projet " + projet.getReferenceProjet(),
                    TypeNotification.NOMENCLATURE_IMPORTEE, projet);
        }

        return nomenclatures.stream().map(this::convertToDto).collect(Collectors.toList());
    }

    private String getCellValueAsString(Cell cell) {
        if (cell == null) return "";
        switch (cell.getCellType()) {
            case STRING: return cell.getStringCellValue();
            case NUMERIC:
                if (DateUtil.isCellDateFormatted(cell)) return cell.getDateCellValue().toString();
                else return String.valueOf((long) cell.getNumericCellValue());
            case BOOLEAN: return String.valueOf(cell.getBooleanCellValue());
            case FORMULA: return cell.getCellFormula();
            default: return "";
        }
    }


    public List<NomenclatureDto> getAllNomenclatures(User currentUser) {
        if (currentUser.getRole() == Role.ROLE_ADMIN) {
            // ADMIN can see all nomenclatures
            return nomenclatureRepository.findAll().stream()
                    .map(this::convertToDto)
                    .collect(Collectors.toList());
        } else if (currentUser.getRole() == Role.ROLE_CHEF_PROJET) {
            // CHEF_PROJET can only see nomenclatures from their projects
            List<Nomenclature> nomenclatures = nomenclatureRepository.findByChefProjetIdWithProject(currentUser.getId());
            return nomenclatures.stream()
                    .map(this::convertToDto)
                    .collect(Collectors.toList());
        } else {
            // Other roles - return empty or implement based on your business logic
            return new ArrayList<>();
        }
    }
}