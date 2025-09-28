package com.example.stage_backend.service;

import com.example.stage_backend.dto.ClientDto;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.model.Client;
import com.example.stage_backend.repository.ClientRepository;
import com.example.stage_backend.repository.ProjetRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class ClientService {

    @Autowired
    private ClientRepository clientRepository;

    @Autowired
    private ProjetRepository projetRepository;

    public ClientDto createClient(ClientDto dto) {
        if (clientRepository.existsByCodeClient(dto.getCodeClient())) {
            throw new RuntimeException("Un client avec ce code existe déjà");
        }

        Client client = new Client();
        client.setNom(dto.getNom());
        client.setCodeClient(dto.getCodeClient());
        client.setAdresse(dto.getAdresse());
        client.setTelephone(dto.getTelephone());
        client.setEmail(dto.getEmail());
        client.setContactPrincipal(dto.getContactPrincipal());
        client.setActif(true);

        client = clientRepository.save(client);
        return convertToDto(client);
    }

    public ClientDto getClient(Long id) {
        Client client = clientRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Client non trouvé"));
        return convertToDto(client);
    }

    public List<ClientDto> getAllClients() {
        return clientRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<ClientDto> getClientsActifs() {
        return clientRepository.findByActifTrue().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public ClientDto updateClient(Long id, ClientDto dto) {
        Client client = clientRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Client non trouvé"));

        if (dto.getNom() != null) {
            client.setNom(dto.getNom());
        }
        if (dto.getAdresse() != null) {
            client.setAdresse(dto.getAdresse());
        }
        if (dto.getTelephone() != null) {
            client.setTelephone(dto.getTelephone());
        }
        if (dto.getEmail() != null) {
            client.setEmail(dto.getEmail());
        }
        if (dto.getContactPrincipal() != null) {
            client.setContactPrincipal(dto.getContactPrincipal());
        }

        client = clientRepository.save(client);
        return convertToDto(client);
    }

    public void deleteClient(Long id) {
        Client client = clientRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Client non trouvé"));

        // Vérifier s'il y a des projets associés
        if (!client.getProjets().isEmpty()) {
            throw new RuntimeException("Impossible de supprimer ce client car il a des projets associés");
        }

        clientRepository.deleteById(id);
    }

    public void desactiverClient(Long id) {
        Client client = clientRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Client non trouvé"));
        client.setActif(false);
        clientRepository.save(client);
    }

    private ClientDto convertToDto(Client client) {
        ClientDto dto = new ClientDto();
        dto.setId(client.getId());
        dto.setNom(client.getNom());
        dto.setCodeClient(client.getCodeClient());
        dto.setAdresse(client.getAdresse());
        dto.setTelephone(client.getTelephone());
        dto.setEmail(client.getEmail());
        dto.setContactPrincipal(client.getContactPrincipal());
        dto.setActif(client.isActif());
        dto.setNombreProjets(client.getProjets().size());
        return dto;
    }
}