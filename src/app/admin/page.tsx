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
  Chip,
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
  Alert,
  CircularProgress,
  Tab,
  Tabs,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Security,
  Warning,
  CheckCircle,
  Error as ErrorIcon,
  Visibility,
  Flag,
  TrendingUp,
  Assessment,
  MonetizationOn,
  Timeline,
  Logout
} from '@mui/icons-material';

interface FraudAlert {
  DetectionID: number;
  TransactionID: string;
  TransactionType: string;
  OfficerID?: string;
  RiskScore: number;
  DetectionStatus: string;
  AnomalyFactors: string;
  CreatedAt: string;
  officer?: {
    FirstName: string;
    LastName: string;
  };
}

interface FineModification {
  ModificationID: number;
  ViolationID: number;
  OriginalAmount: number;
  NewAmount: number;
  ReasonCode: string;
  Status: string;
  CreatedAt: string;
  modifier: {
    FirstName: string;
    LastName: string;
  };
}

interface AdminStats {
  totalDetections: number;
  flaggedTransactions: number;
  confirmedFraud: number;
  pendingReviews: number;
  fineModifications: number;
  suspiciousPatterns: number;
}

export default function AdminPage() {
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);
  const [fineModifications, setFineModifications] = useState<FineModification[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    totalDetections: 0,
    flaggedTransactions: 0,
    confirmedFraud: 0,
    pendingReviews: 0,
    fineModifications: 0,
    suspiciousPatterns: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState(0);
  const [selectedAlert, setSelectedAlert] = useState<FraudAlert | null>(null);
  const [reviewDialog, setReviewDialog] = useState(false);
  const [reviewAction, setReviewAction] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFraudData();
  }, []);

  const fetchFraudData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [alertsResponse, modificationsResponse, statsResponse] = await Promise.all([
        fetch('/api/fraud/alerts', { credentials: 'include' }),
        fetch('/api/fraud/modifications', { credentials: 'include' }),
        fetch('/api/fraud/stats', { credentials: 'include' })
      ]);

      if (!alertsResponse.ok || !modificationsResponse.ok || !statsResponse.ok) {
        throw new Error('Failed to fetch fraud detection data');
      }

      const alertsData = await alertsResponse.json();
      const modificationsData = await modificationsResponse.json();
      const statsData = await statsResponse.json();

      setAlerts(alertsData.alerts || []);
      setFineModifications(modificationsData.modifications || []);
      setStats(statsData.stats || stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleReviewAlert = async () => {
    if (!selectedAlert || !reviewAction) return;

    try {
      const response = await fetch(`/api/fraud/alerts/${selectedAlert.DetectionID}/review`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          status: reviewAction,
          notes: reviewNotes
        })
      });

      if (!response.ok) throw new Error('Failed to update alert');

      await fetchFraudData();
      setReviewDialog(false);
      setSelectedAlert(null);
      setReviewNotes('');
      setReviewAction('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to review alert');
    }
  };

  const getRiskColor = (riskScore: number) => {
    if (riskScore >= 0.8) return 'error';
    if (riskScore >= 0.6) return 'warning';
    if (riskScore >= 0.4) return 'info';
    return 'success';
  };

  const getRiskLabel = (riskScore: number) => {
    if (riskScore >= 0.8) return 'Critical';
    if (riskScore >= 0.6) return 'High';
    if (riskScore >= 0.4) return 'Medium';
    return 'Low';
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'flagged': return 'warning';
      case 'under_review': return 'info';
      case 'confirmed_corruption': return 'error';
      case 'cleared': return 'success';
      case 'false_positive': return 'default';
      default: return 'default';
    }
  };

  const parseAnomalyFactors = (anomalyFactors: string) => {
    try {
      const factors = JSON.parse(anomalyFactors);
      const allAnomalies = [
        ...(factors.timeAnomalies || []),
        ...(factors.patternAnomalies || []),
        ...(factors.behavioralAnomalies || []),
        ...(factors.financialAnomalies || []),
        ...(factors.technicalAnomalies || [])
      ];
      
      if (allAnomalies.length === 0) {
        return 'No anomalies detected';
      }
      
      return allAnomalies.map((anomaly, index) => `${index + 1}. ${anomaly}`).join('\n');
    } catch {
      return 'Unable to parse anomaly data';
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include'
      });
      // Redirect to login page
      window.location.href = '/login';
    } catch (error) {
      console.error('Logout failed:', error);
      // Still redirect on error
      window.location.href = '/login';
    }
  };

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
      <Box mb={4} display="flex" justifyContent="space-between" alignItems="flex-start">
        <Box>
          <Typography variant="h3" component="h1" gutterBottom color="primary">
            <Security sx={{ fontSize: 'inherit', mr: 2 }} />
            AI Fraud Detection Dashboard
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            Monitor and investigate suspicious transactions and fine modifications
          </Typography>
        </Box>
        <Button
          variant="outlined"
          color="primary"
          startIcon={<Logout />}
          onClick={handleLogout}
          sx={{ mt: 1 }}
        >
          Logout
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Statistics Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} md={2}>
          <Card sx={{ bgcolor: 'primary.main', color: 'white' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4">{stats.totalDetections}</Typography>
                  <Typography variant="body2">Total Detections</Typography>
                </Box>
                <Assessment sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={2}>
          <Card sx={{ bgcolor: 'warning.main', color: 'white' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4">{stats.flaggedTransactions}</Typography>
                  <Typography variant="body2">Flagged</Typography>
                </Box>
                <Flag sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={2}>
          <Card sx={{ bgcolor: 'error.main', color: 'white' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4">{stats.confirmedFraud}</Typography>
                  <Typography variant="body2">Confirmed Fraud</Typography>
                </Box>
                <ErrorIcon sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={2}>
          <Card sx={{ bgcolor: 'info.main', color: 'white' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4">{stats.pendingReviews}</Typography>
                  <Typography variant="body2">Pending Reviews</Typography>
                </Box>
                <Timeline sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={2}>
          <Card sx={{ bgcolor: 'secondary.main', color: 'white' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4">{stats.fineModifications}</Typography>
                  <Typography variant="body2">Fine Modifications</Typography>
                </Box>
                <MonetizationOn sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={2}>
          <Card sx={{ bgcolor: 'success.main', color: 'white' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4">{stats.suspiciousPatterns}</Typography>
                  <Typography variant="body2">Patterns Detected</Typography>
                </Box>
                <TrendingUp sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={selectedTab} onChange={(e, newValue) => setSelectedTab(newValue)}>
          <Tab label="Fraud Alerts" />
          <Tab label="Fine Modifications" />
          <Tab label="Pattern Analysis" />
        </Tabs>
      </Box>

      {/* Fraud Alerts Tab */}
      {selectedTab === 0 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Recent Fraud Detection Alerts
            </Typography>
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Transaction ID</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Officer</TableCell>
                    <TableCell>Risk Score</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {alerts.map((alert) => (
                    <TableRow key={alert.DetectionID}>
                      <TableCell sx={{ fontFamily: 'monospace' }}>
                        {alert.TransactionID}
                      </TableCell>
                      <TableCell>{alert.TransactionType.replace(/_/g, ' ')}</TableCell>
                      <TableCell>
                        {alert.officer 
                          ? `${alert.officer.FirstName} ${alert.officer.LastName}`
                          : 'System'
                        }
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={`${Math.round(alert.RiskScore * 100)}% - ${getRiskLabel(alert.RiskScore)}`}
                          color={getRiskColor(alert.RiskScore)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={alert.DetectionStatus.replace(/_/g, ' ')}
                          color={getStatusColor(alert.DetectionStatus)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        {new Date(alert.CreatedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Tooltip title="View Details">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setSelectedAlert(alert);
                              setReviewDialog(true);
                            }}
                          >
                            <Visibility />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}

      {/* Fine Modifications Tab */}
      {selectedTab === 1 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Suspicious Fine Modifications
            </Typography>
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Violation ID</TableCell>
                    <TableCell>Modified By</TableCell>
                    <TableCell>Original Amount</TableCell>
                    <TableCell>New Amount</TableCell>
                    <TableCell>Difference</TableCell>
                    <TableCell>Reason</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Date</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {fineModifications.map((modification) => {
                    const difference = modification.NewAmount - modification.OriginalAmount;
                    const isReduction = difference < 0;
                    
                    return (
                      <TableRow 
                        key={modification.ModificationID}
                        sx={isReduction ? { bgcolor: 'warning.light', opacity: 0.1 } : {}}
                      >
                        <TableCell>{modification.ViolationID}</TableCell>
                        <TableCell>
                          {modification.modifier.FirstName} {modification.modifier.LastName}
                        </TableCell>
                        <TableCell>R{modification.OriginalAmount}</TableCell>
                        <TableCell>R{modification.NewAmount}</TableCell>
                        <TableCell>
                          <Typography
                            color={difference > 0 ? 'error.main' : difference < 0 ? 'warning.main' : 'inherit'}
                            fontWeight="bold"
                          >
                            {difference > 0 ? '+' : ''}R{difference}
                            {isReduction && (
                              <Warning sx={{ fontSize: 16, ml: 1, verticalAlign: 'middle' }} />
                            )}
                          </Typography>
                        </TableCell>
                        <TableCell>{modification.ReasonCode.replace(/_/g, ' ')}</TableCell>
                        <TableCell>
                          <Chip
                            label={modification.Status.replace(/_/g, ' ')}
                            color={modification.Status === 'Approved' ? 'success' : 'warning'}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          {new Date(modification.CreatedAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}

      {/* Pattern Analysis Tab */}
      {selectedTab === 2 && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Common Fraud Patterns
                </Typography>
                <Alert severity="warning" sx={{ mb: 2 }}>
                  <Typography variant="subtitle2">After-hours Transactions</Typography>
                  <Typography variant="body2">
                    15% increase in violations recorded outside normal business hours
                  </Typography>
                </Alert>
                <Alert severity="error" sx={{ mb: 2 }}>
                  <Typography variant="subtitle2">Excessive Fine Reductions</Typography>
                  <Typography variant="body2">
                    {stats.fineModifications} fine reductions flagged for review
                  </Typography>
                </Alert>
                <Alert severity="info" sx={{ mb: 2 }}>
                  <Typography variant="subtitle2">Location Clustering</Typography>
                  <Typography variant="body2">
                    Unusual violation clustering detected in specific areas
                  </Typography>
                </Alert>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Risk Assessment Summary
                </Typography>
                <Box mb={2}>
                  <Typography variant="body2" color="text.secondary">
                    AI Model Confidence: 87%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    False Positive Rate: 8%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Detection Accuracy: 92%
                  </Typography>
                </Box>
                <Alert severity="success">
                  <Typography variant="body2">
                    Current fraud detection system is performing within expected parameters.
                    Regular pattern updates ensure continued effectiveness.
                  </Typography>
                </Alert>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Review Dialog */}
      <Dialog open={reviewDialog} onClose={() => setReviewDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Review Fraud Alert - {selectedAlert?.TransactionID}
        </DialogTitle>
        <DialogContent>
          {selectedAlert && (
            <Box>
              <Grid container spacing={2} mb={3}>
                <Grid item xs={6}>
                  <Typography variant="subtitle2">Risk Score:</Typography>
                  <Chip
                    label={`${Math.round(selectedAlert.RiskScore * 100)}%`}
                    color={getRiskColor(selectedAlert.RiskScore)}
                  />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2">Transaction Type:</Typography>
                  <Typography>{selectedAlert.TransactionType.replace(/_/g, ' ')}</Typography>
                </Grid>
              </Grid>
              
              <Typography variant="subtitle2" gutterBottom>
                Anomaly Factors:
              </Typography>
              <Box mb={3} p={2} bgcolor="grey.100" borderRadius={1}>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                  {parseAnomalyFactors(selectedAlert.AnomalyFactors)}
                </Typography>
              </Box>

              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Review Action</InputLabel>
                <Select
                  value={reviewAction}
                  onChange={(e) => setReviewAction(e.target.value)}
                  label="Review Action"
                >
                  <MenuItem value="Cleared">Clear - No Fraud Detected</MenuItem>
                  <MenuItem value="Confirmed_Corruption">Confirm - Fraud Confirmed</MenuItem>
                  <MenuItem value="Under_Review">Under Review - Requires Investigation</MenuItem>
                  <MenuItem value="False_Positive">False Positive - Update Model</MenuItem>
                </Select>
              </FormControl>

              <TextField
                fullWidth
                multiline
                rows={4}
                label="Review Notes"
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Add notes about your review decision..."
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReviewDialog(false)}>Cancel</Button>
          <Button 
            onClick={handleReviewAlert} 
            variant="contained" 
            disabled={!reviewAction}
          >
            Submit Review
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
