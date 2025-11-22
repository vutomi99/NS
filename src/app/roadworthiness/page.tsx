"use client";

import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  CircularProgress,
  IconButton,
  Tooltip,
  FormControlLabel,
  Switch,
  Divider
} from '@mui/material';
import {
  CarRepair,
  Search,
  Add,
  Edit,
  Visibility,
  Warning,
  CheckCircle,
  Cancel,
  DirectionsCar,
  Assignment,
  Schedule
} from '@mui/icons-material';

interface Vehicle {
  VehicleID: number;
  RegistrationNumber: string;
  Make: string;
  Model: string;
  Year: number;
  Color: string;
  RoadworthyStatus: string;
  users: {
    FirstName: string;
    LastName: string;
    Email: string;
  };
}

interface Inspection {
  InspectionID: number;
  VehicleID: number;
  InspectionDate: string;
  Status: string;
  Notes?: string;
  NextInspectionDate?: string;
  vehicles: {
    RegistrationNumber: string;
    Make: string;
    Model: string;
  };
}

interface InspectionAlert {
  AlertID: number;
  VehicleID: number;
  AlertType: string;
  Priority: string;
  Message: string;
  Status: string;
  CreatedAt: string;
  vehicles: {
    RegistrationNumber: string;
    Make: string;
    Model: string;
  };
}

interface NewInspectionData {
  VehicleID: number;
  Status: string;
  Notes: string;
  NextInspectionDate?: string;
}

export default function RoadworthinessPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [alerts, setAlerts] = useState<InspectionAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [inspectionDialog, setInspectionDialog] = useState(false);
  const [newInspection, setNewInspection] = useState<NewInspectionData>({
    VehicleID: 0,
    Status: '',
    Notes: '',
    NextInspectionDate: ''
  });
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [showOverdueOnly, setShowOverdueOnly] = useState(false);
  const [historyDialog, setHistoryDialog] = useState(false);
  const [editDialog, setEditDialog] = useState(false);
  const [vehicleToEdit, setVehicleToEdit] = useState<Vehicle | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      console.log('Starting fetchData...');
      setLoading(true);
      setError(null);

      const [vehiclesResponse, inspectionsResponse, alertsResponse] = await Promise.all([
        fetch('/api/roadworthiness/vehicles', { credentials: 'include' }),
        fetch('/api/roadworthiness/inspections', { credentials: 'include' }),
        fetch('/api/roadworthiness/alerts', { credentials: 'include' })
      ]);

      if (!vehiclesResponse.ok || !inspectionsResponse.ok || !alertsResponse.ok) {
        throw new Error('Failed to fetch roadworthiness data');
      }

      const vehiclesData = await vehiclesResponse.json();
      const inspectionsData = await inspectionsResponse.json();
      const alertsData = await alertsResponse.json();

      console.log('Fetched vehicles data:', vehiclesData.vehicles);
      console.log('Setting vehicles state with', (vehiclesData.vehicles || []).length, 'vehicles');
      
      setVehicles(vehiclesData.vehicles || []);
      setInspections(inspectionsData.inspections || []);
      setAlerts(alertsData.alerts || []);
      
      // Debug logging
      console.log('Fetched inspections:', inspectionsData.inspections);
      console.log('Total inspections count:', (inspectionsData.inspections || []).length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInspection = async () => {
    if (!selectedVehicle || !newInspection.Status) {
      setError('Please select a vehicle and status');
      return;
    }

    try {
      const response = await fetch('/api/roadworthiness/inspections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...newInspection,
          VehicleID: selectedVehicle.VehicleID,
          InspectionDate: new Date().toISOString().split('T')[0]
        })
      });

      if (!response.ok) throw new Error('Failed to create inspection');

      const data = await response.json();
      
      if (data.success) {
        setSuccessMessage('Inspection recorded successfully');
        setInspectionDialog(false);
        setNewInspection({ VehicleID: 0, Status: '', Notes: '', NextInspectionDate: '' });
        setSelectedVehicle(null);
        await fetchData();
      } else {
        throw new Error(data.error || 'Failed to create inspection');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create inspection');
    }
  };

  const handleUpdateVehicleStatus = async () => {
    if (!vehicleToEdit) return;

    console.log('Updating vehicle status:', {
      vehicleId: vehicleToEdit.VehicleID,
      currentStatus: vehicleToEdit.RoadworthyStatus
    });

    try {
      const response = await fetch(`/api/roadworthiness/vehicles/${vehicleToEdit.VehicleID}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          RoadworthyStatus: vehicleToEdit.RoadworthyStatus
        })
      });

      console.log('Update response status:', response.status);
      const responseData = await response.json();
      console.log('Update response data:', responseData);

      if (!response.ok) {
        throw new Error(responseData.error || 'Failed to update vehicle status');
      }

      setSuccessMessage('Vehicle status updated successfully');
      setEditDialog(false);
      setVehicleToEdit(null);
      console.log('Refreshing data after update...');
      await fetchData(); // Refresh the data
    } catch (err) {
      console.error('Update error:', err);
      setError(err instanceof Error ? err.message : 'Failed to update vehicle status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'roadworthy': return 'success';
      case 'not_roadworthy': return 'error';
      case 'pending_inspection': return 'warning';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'critical': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const filteredVehicles = vehicles.filter(vehicle => {
    const matchesSearch = vehicle.RegistrationNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vehicle.Make.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vehicle.Model.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         `${vehicle.users.FirstName} ${vehicle.users.LastName}`.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || vehicle.RoadworthyStatus.toLowerCase() === filterStatus.toLowerCase();
    
    const matchesOverdue = !showOverdueOnly || vehicle.RoadworthyStatus === 'Pending_Inspection';

    return matchesSearch && matchesStatus && matchesOverdue;
  });

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
          <CircularProgress size={60} />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header */}
      <Box mb={4}>
        <Typography variant="h3" component="h1" gutterBottom color="primary">
          <CarRepair sx={{ fontSize: 'inherit', mr: 2 }} />
          Vehicle Roadworthiness Inspection
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          Manage vehicle inspections and roadworthiness status tracking
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {successMessage && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}

      {/* Statistics Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} md={3}>
          <Card sx={{ bgcolor: 'success.main', color: 'white' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4">
                    {vehicles.filter(v => v.RoadworthyStatus === 'Roadworthy').length}
                  </Typography>
                  <Typography variant="body2">Roadworthy Vehicles</Typography>
                </Box>
                <CheckCircle sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ bgcolor: 'error.main', color: 'white' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4">
                    {vehicles.filter(v => v.RoadworthyStatus === 'Not_Roadworthy').length}
                  </Typography>
                  <Typography variant="body2">Not Roadworthy</Typography>
                </Box>
                <Cancel sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ bgcolor: 'warning.main', color: 'white' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4">
                    {vehicles.filter(v => v.RoadworthyStatus === 'Pending_Inspection').length}
                  </Typography>
                  <Typography variant="body2">Pending Inspection</Typography>
                </Box>
                <Schedule sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ bgcolor: 'info.main', color: 'white' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4">{alerts.length}</Typography>
                  <Typography variant="body2">Active Alerts</Typography>
                </Box>
                <Warning sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Alerts Section */}
      {alerts.length > 0 && (
        <Card sx={{ mb: 4, border: '2px solid', borderColor: 'warning.main' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              <Warning sx={{ verticalAlign: 'middle', mr: 1 }} />
              Critical Inspection Alerts
            </Typography>
            <Grid container spacing={2}>
              {alerts.slice(0, 3).map((alert) => (
                <Grid item xs={12} md={4} key={alert.AlertID}>
                  <Alert severity="warning">
                    <Typography variant="subtitle2" gutterBottom>
                      {alert.vehicles.RegistrationNumber} - {alert.AlertType.replace(/_/g, ' ')}
                    </Typography>
                    <Typography variant="body2">
                      {alert.Message}
                    </Typography>
                  </Alert>
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Search and Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Search Vehicles"
                placeholder="Registration, make, model, or owner name"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ mr: 1, color: 'action.active' }} />
                }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>Filter by Status</InputLabel>
                <Select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  label="Filter by Status"
                >
                  <MenuItem value="all">All Statuses</MenuItem>
                  <MenuItem value="roadworthy">Roadworthy</MenuItem>
                  <MenuItem value="not_roadworthy">Not Roadworthy</MenuItem>
                  <MenuItem value="pending_inspection">Pending Inspection</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControlLabel
                control={
                  <Switch
                    checked={showOverdueOnly}
                    onChange={(e) => setShowOverdueOnly(e.target.checked)}
                    color="warning"
                  />
                }
                label="Overdue Only"
              />
            </Grid>
            <Grid item xs={12} md={2}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<Add />}
                onClick={() => setInspectionDialog(true)}
                disabled={!selectedVehicle}
              >
                New Inspection
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Vehicles Table */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Vehicle Inspection Management
          </Typography>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Select</TableCell>
                  <TableCell>Registration</TableCell>
                  <TableCell>Vehicle Details</TableCell>
                  <TableCell>Owner</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Last Inspection</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredVehicles.map((vehicle) => {
                  const lastInspection = inspections.find(i => i.VehicleID === vehicle.VehicleID);
                  
                  return (
                    <TableRow 
                      key={vehicle.VehicleID}
                      selected={selectedVehicle?.VehicleID === vehicle.VehicleID}
                      onClick={() => setSelectedVehicle(vehicle)}
                      sx={{ 
                        cursor: 'pointer',
                        '&:hover': { bgcolor: 'action.hover' }
                      }}
                    >
                      <TableCell>
                        <IconButton
                          color={selectedVehicle?.VehicleID === vehicle.VehicleID ? 'primary' : 'default'}
                          size="small"
                        >
                          <DirectionsCar />
                        </IconButton>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>
                        {vehicle.RegistrationNumber}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {vehicle.Year} {vehicle.Make} {vehicle.Model}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Color: {vehicle.Color}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {vehicle.users.FirstName} {vehicle.users.LastName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {vehicle.users.Email}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={vehicle.RoadworthyStatus.replace(/_/g, ' ')}
                          color={getStatusColor(vehicle.RoadworthyStatus)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        {lastInspection ? (
                          <Box>
                            <Typography variant="body2">
                              {new Date(lastInspection.InspectionDate).toLocaleDateString()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Next: {lastInspection.NextInspectionDate 
                                ? new Date(lastInspection.NextInspectionDate).toLocaleDateString()
                                : 'Not scheduled'
                              }
                            </Typography>
                          </Box>
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            No inspections
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Tooltip title="View History">
                          <IconButton 
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedVehicle(vehicle);
                              setHistoryDialog(true);
                            }}
                          >
                            <Visibility />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit">
                          <IconButton 
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              setVehicleToEdit(vehicle);
                              setEditDialog(true);
                            }}
                          >
                            <Edit />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* New Inspection Dialog */}
      <Dialog open={inspectionDialog} onClose={() => setInspectionDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Assignment sx={{ verticalAlign: 'middle', mr: 1 }} />
          Record Vehicle Inspection
        </DialogTitle>
        <DialogContent>
          {selectedVehicle && (
            <Box>
              <Alert severity="info" sx={{ mb: 3 }}>
                <Typography variant="subtitle2">
                  Vehicle: {selectedVehicle.RegistrationNumber}
                </Typography>
                <Typography variant="body2">
                  {selectedVehicle.Year} {selectedVehicle.Make} {selectedVehicle.Model}
                </Typography>
                <Typography variant="body2">
                  Owner: {selectedVehicle.users.FirstName} {selectedVehicle.users.LastName}
                </Typography>
              </Alert>

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <FormControl fullWidth>
                    <InputLabel>Inspection Result *</InputLabel>
                    <Select
                      value={newInspection.Status}
                      onChange={(e) => setNewInspection({ ...newInspection, Status: e.target.value })}
                      label="Inspection Result *"
                    >
                      <MenuItem value="Roadworthy">Roadworthy - Pass</MenuItem>
                      <MenuItem value="Not_Roadworthy">Not Roadworthy - Fail</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Next Inspection Date"
                    type="date"
                    value={newInspection.NextInspectionDate}
                    onChange={(e) => setNewInspection({ ...newInspection, NextInspectionDate: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={4}
                    label="Inspection Notes"
                    value={newInspection.Notes}
                    onChange={(e) => setNewInspection({ ...newInspection, Notes: e.target.value })}
                    placeholder="Record any defects, issues, or observations from the inspection..."
                  />
                </Grid>
              </Grid>

              {newInspection.Status === 'Not_Roadworthy' && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  <Typography variant="subtitle2">Vehicle Failed Inspection</Typography>
                  <Typography variant="body2">
                    This vehicle will be flagged as not roadworthy. Police officers will be notified
                    if this vehicle is involved in any traffic violations.
                  </Typography>
                </Alert>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInspectionDialog(false)}>Cancel</Button>
          <Button 
            onClick={handleCreateInspection} 
            variant="contained"
            disabled={!newInspection.Status}
          >
            Record Inspection
          </Button>
        </DialogActions>
      </Dialog>

      {/* Vehicle History Dialog */}
      <Dialog open={historyDialog} onClose={() => setHistoryDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Inspection History - {selectedVehicle?.RegistrationNumber}
        </DialogTitle>
        <DialogContent>
          {selectedVehicle && (
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Vehicle Details
              </Typography>
              <Grid container spacing={2} mb={3}>
                <Grid item xs={6}>
                  <Typography variant="body2">
                    <strong>Make/Model:</strong> {selectedVehicle.Year} {selectedVehicle.Make} {selectedVehicle.Model}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2">
                    <strong>Owner:</strong> {selectedVehicle.users.FirstName} {selectedVehicle.users.LastName}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="body2">
                      <strong>Current Status:</strong>
                    </Typography>
                    <Chip
                      label={selectedVehicle.RoadworthyStatus.replace(/_/g, ' ')}
                      color={getStatusColor(selectedVehicle.RoadworthyStatus)}
                      size="small"
                    />
                  </Box>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              <Typography variant="subtitle2" gutterBottom>
                Inspection History
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Inspector</TableCell>
                      <TableCell>Next Due</TableCell>
                      <TableCell>Notes</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(() => {
                      const filteredInspections = inspections
                        .filter(inspection => inspection.VehicleID === selectedVehicle.VehicleID);
                      
                      console.log('Selected Vehicle ID:', selectedVehicle?.VehicleID);
                      console.log('All inspections:', inspections);
                      console.log('Filtered inspections for vehicle:', filteredInspections);
                      
                      return filteredInspections.map((inspection) => (
                        <TableRow key={inspection.InspectionID}>
                          <TableCell>
                            {new Date(inspection.InspectionDate).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={inspection.Status.replace(/_/g, ' ')}
                              color={getStatusColor(inspection.Status)}
                              size="small"
                            />
                          </TableCell>
                          <TableCell>Inspector</TableCell>
                          <TableCell>
                            {inspection.NextInspectionDate 
                              ? new Date(inspection.NextInspectionDate).toLocaleDateString()
                              : 'Not set'
                            }
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ maxWidth: 200, wordWrap: 'break-word' }}>
                              {inspection.Notes || 'No notes'}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ));
                    })()}
                    {(() => {
                      const filteredCount = inspections.filter(inspection => inspection.VehicleID === selectedVehicle.VehicleID).length;
                      return filteredCount === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} align="center">
                          <Typography variant="body2" color="text.secondary">
                            No inspection history available
                          </Typography>
                        </TableCell>
                      </TableRow>
                    );
                    })()}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHistoryDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Vehicle Dialog */}
      <Dialog open={editDialog} onClose={() => setEditDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Update Vehicle Status - {vehicleToEdit?.RegistrationNumber}
        </DialogTitle>
        <DialogContent>
          {vehicleToEdit && (
            <Box sx={{ pt: 1 }}>
              <Typography variant="subtitle2" gutterBottom>
                Quick Status Update
              </Typography>
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Roadworthy Status</InputLabel>
                <Select
                  value={vehicleToEdit.RoadworthyStatus}
                  onChange={(e) => setVehicleToEdit({
                    ...vehicleToEdit,
                    RoadworthyStatus: e.target.value
                  })}
                  label="Roadworthy Status"
                >
                  <MenuItem value="Roadworthy">Roadworthy</MenuItem>
                  <MenuItem value="Not_Roadworthy">Not Roadworthy</MenuItem>
                  <MenuItem value="Pending_Inspection">Pending Inspection</MenuItem>
                </Select>
              </FormControl>
              
              <Alert severity="info" sx={{ mt: 2 }}>
                <Typography variant="body2">
                  This will update the vehicle's roadworthy status. For formal inspections, 
                  please use the "Record Inspection" function instead.
                </Typography>
              </Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialog(false)}>Cancel</Button>
          <Button 
            onClick={handleUpdateVehicleStatus} 
            variant="contained"
          >
            Update Status
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}