import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  Table,
  Button,
  Modal,
  Form,
  Badge,
  ProgressBar,
  Alert,
  Spinner
} from 'react-bootstrap';
import { FaPlay, FaPause, FaStop, FaCheck, FaEdit, FaEye, FaIndustry } from 'react-icons/fa';
import api from '../../services/api';

const Production = () => {
  const [productions, setProductions] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedProduction, setSelectedProduction] = useState(null);
  const [selectedProject, setSelectedProject] = useState('');
  const [updateData, setUpdateData] = useState({
    statut: '',
    progressionPourcentage: 0,
    dateFinPrevue: '',
    notes: '',
    ligneProduction: '',
    responsableProduction: ''
  });

  useEffect(() => {
    loadProductions();
    loadProjects();
  }, []);

  const loadProductions = async () => {
    try {
      setLoading(true);
      const response = await api.get('/production/en-cours');
      setProductions(response.data || []);
    } catch (error) {
      console.error('Error loading productions:', error);
      setError('Erreur lors du chargement des productions');
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const response = await api.get('/projets');
      setProjects(response.data || []);
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  };

  const startProduction = async () => {
    if (!selectedProject) {
      setError('Veuillez sélectionner un projet');
      return;
    }

    try {
      await api.post(`/production/projet/${selectedProject}/start`);
      setShowModal(false);
      setSelectedProject('');
      loadProductions();
      setError('');
    } catch (error) {
      console.error('Error starting production:', error);
      setError('Erreur lors du démarrage de la production');
    }
  };

  const getProductionByProject = async (projectId) => {
    try {
      const response = await api.get(`/production/projet/${projectId}`);
      return response.data;
    } catch (error) {
      console.error('Error getting production:', error);
      return null;
    }
  };

  const openUpdateModal = async (production) => {
    setSelectedProduction(production);
    
    // Get full production details
    const fullProduction = await getProductionByProject(production.projetId);
    if (fullProduction) {
      setUpdateData({
        statut: fullProduction.statut || '',
        progressionPourcentage: fullProduction.progressionPourcentage || 0,
        dateFinPrevue: fullProduction.dateFinPrevue ? fullProduction.dateFinPrevue.split('T')[0] : '',
        notes: fullProduction.notes || '',
        ligneProduction: fullProduction.ligneProduction || '',
        responsableProduction: fullProduction.responsableProduction || ''
      });
    }
    
    setShowUpdateModal(true);
  };

  const updateProduction = async () => {
    if (!selectedProduction) return;

    try {
      await api.put(`/production/projet/${selectedProduction.projetId}/status`, updateData);
      setShowUpdateModal(false);
      loadProductions();
      setError('');
    } catch (error) {
      console.error('Error updating production:', error);
      setError('Erreur lors de la mise à jour de la production');
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      'NON_DEMARRE': { variant: 'secondary', text: 'Non démarré' },
      'EN_PREPARATION': { variant: 'info', text: 'En préparation' },
      'EN_COURS': { variant: 'primary', text: 'En cours' },
      'EN_PAUSE': { variant: 'warning', text: 'En pause' },
      'TERMINE': { variant: 'success', text: 'Terminé' },
      'CONTROLE_QUALITE': { variant: 'info', text: 'Contrôle qualité' },
      'VALIDE': { variant: 'success', text: 'Validé' },
      'PROBLEME': { variant: 'danger', text: 'Problème' }
    };

    const config = statusMap[status] || { variant: 'secondary', text: status };
    return <Badge bg={config.variant}>{config.text}</Badge>;
  };

  const getProgressVariant = (percentage) => {
    if (percentage < 30) return 'danger';
    if (percentage < 60) return 'warning';
    if (percentage < 90) return 'info';
    return 'success';
  };

  if (loading) {
    return (
      <Container className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3">Chargement des productions...</p>
      </Container>
    );
  }

  return (
    <Container fluid className="py-4">
      <Row className="mb-4">
        <Col>
          <h2><FaIndustry className="me-2" />Gestion de la Production</h2>
        </Col>
        <Col className="text-end">
          <Button variant="primary" onClick={() => setShowModal(true)}>
            <FaPlay className="me-2" />
            Démarrer une Production
          </Button>
        </Col>
      </Row>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Card>
        <Card.Body>
          <Table striped bordered hover responsive>
            <thead>
              <tr>
                <th>Projet</th>
                <th>Statut</th>
                <th>Progression</th>
                <th>Date Lancement</th>
                <th>Date Fin Prévue</th>
                <th>Responsable</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {productions.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center">
                    Aucune production en cours
                  </td>
                </tr>
              ) : (
                productions.map((production) => (
                  <tr key={production.id}>
                    <td>{production.projetReference || `Projet ${production.projetId}`}</td>
                    <td>{getStatusBadge(production.statut)}</td>
                    <td>
                      <ProgressBar 
                        now={production.progressionPourcentage} 
                        variant={getProgressVariant(production.progressionPourcentage)}
                        label={`${production.progressionPourcentage}%`}
                      />
                    </td>
                    <td>
                      {production.dateLancement 
                        ? new Date(production.dateLancement).toLocaleDateString()
                        : '-'}
                    </td>
                    <td>
                      {production.dateFinPrevue 
                        ? new Date(production.dateFinPrevue).toLocaleDateString()
                        : '-'}
                    </td>
                    <td>{production.responsableProduction || '-'}</td>
                    <td>
                      <Button
                        size="sm"
                        variant="outline-primary"
                        className="me-1"
                        onClick={() => openUpdateModal(production)}
                      >
                        <FaEdit />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      {/* Start Production Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Démarrer une Production</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Sélectionner un Projet</Form.Label>
              <Form.Select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
              >
                <option value="">-- Choisir un projet --</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.referenceProjet} - {project.nomProjet}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Annuler
          </Button>
          <Button variant="primary" onClick={startProduction}>
            <FaPlay className="me-2" />
            Démarrer
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Update Production Modal */}
      <Modal show={showUpdateModal} onHide={() => setShowUpdateModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Mettre à jour la Production</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Statut</Form.Label>
                  <Form.Select
                    value={updateData.statut}
                    onChange={(e) => setUpdateData({...updateData, statut: e.target.value})}
                  >
                    <option value="NON_DEMARRE">Non démarré</option>
                    <option value="EN_PREPARATION">En préparation</option>
                    <option value="EN_COURS">En cours</option>
                    <option value="EN_PAUSE">En pause</option>
                    <option value="TERMINE">Terminé</option>
                    <option value="CONTROLE_QUALITE">Contrôle qualité</option>
                    <option value="VALIDE">Validé</option>
                    <option value="PROBLEME">Problème</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Progression (%)</Form.Label>
                  <Form.Control
                    type="number"
                    min="0"
                    max="100"
                    value={updateData.progressionPourcentage}
                    onChange={(e) => setUpdateData({
                      ...updateData, 
                      progressionPourcentage: parseInt(e.target.value) || 0
                    })}
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Date Fin Prévue</Form.Label>
                  <Form.Control
                    type="date"
                    value={updateData.dateFinPrevue}
                    onChange={(e) => setUpdateData({...updateData, dateFinPrevue: e.target.value})}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Ligne de Production</Form.Label>
                  <Form.Control
                    type="text"
                    value={updateData.ligneProduction}
                    onChange={(e) => setUpdateData({...updateData, ligneProduction: e.target.value})}
                    placeholder="Ex: Ligne A"
                  />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label>Responsable Production</Form.Label>
              <Form.Control
                type="text"
                value={updateData.responsableProduction}
                onChange={(e) => setUpdateData({...updateData, responsableProduction: e.target.value})}
                placeholder="Nom du responsable"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Notes</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={updateData.notes}
                onChange={(e) => setUpdateData({...updateData, notes: e.target.value})}
                placeholder="Notes et observations..."
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowUpdateModal(false)}>
            Annuler
          </Button>
          <Button variant="primary" onClick={updateProduction}>
            Mettre à jour
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default Production;