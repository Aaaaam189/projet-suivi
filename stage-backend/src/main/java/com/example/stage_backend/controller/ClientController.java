package com.example.stage_backend.controller;

import com.example.stage_backend.dto.ClientDto;
import com.example.stage_backend.service.ClientService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/clients")
@CrossOrigin(origins = "http://localhost:3000")
public class ClientController {

    @Autowired
    private ClientService clientService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')") // Add ROLE_ prefix
    public ResponseEntity<ClientDto> createClient(@RequestBody ClientDto dto) {
        ClientDto client = clientService.createClient(dto);
        return new ResponseEntity<>(client, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')") // Add ROLE_ prefix
    public ResponseEntity<ClientDto> updateClient(@PathVariable Long id, @RequestBody ClientDto dto) {
        ClientDto client = clientService.updateClient(id, dto);
        return ResponseEntity.ok(client);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN')") // Add ROLE_ prefix
    public ResponseEntity<Void> deleteClient(@PathVariable Long id) {
        clientService.deleteClient(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ClientDto>> getAllClients() {
        List<ClientDto> clients = clientService.getAllClients();
        return ResponseEntity.ok(clients);
    }

    @GetMapping("/actifs")
    public ResponseEntity<List<ClientDto>> getClientsActifs() {
        List<ClientDto> clients = clientService.getClientsActifs();
        return ResponseEntity.ok(clients);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ClientDto> getClient(@PathVariable Long id) {
        ClientDto client = clientService.getClient(id);
        return ResponseEntity.ok(client);
    }

    @PutMapping("/{id}/desactiver")
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<Void> desactiverClient(@PathVariable Long id) {
        clientService.desactiverClient(id);
        return ResponseEntity.ok().build();
    }
}
