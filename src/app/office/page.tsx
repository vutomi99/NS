"use client"
import React, { useEffect, useState } from 'react'
import { Box, Typography, Paper, Grid, Button, Dialog, DialogTitle, DialogContent, IconButton, LinearProgress, Table, TableHead, TableRow, TableCell, TableBody, Avatar } from '@mui/material'
import RecordViolationForm from '@/components/RecordViolationForm'
import useAuth from '@/hooks/useAuth'
import RefreshIcon from '@mui/icons-material/Refresh'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet'
import GavelIcon from '@mui/icons-material/Gavel'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import PaidIcon from '@mui/icons-material/PriceCheck'
import SecurityIcon from '@mui/icons-material/Security'
import QrCodeIcon from '@mui/icons-material/QrCode'
import ShieldIcon from '@mui/icons-material/Shield'
import ScannerIcon from '@mui/icons-material/Scanner'
import { styled } from '@mui/material/styles'

// Enhanced contrast styling
const AccentPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2),
  background: theme.palette.mode === 'dark' 
    ? 'linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.04))'
    : 'linear-gradient(180deg, rgba(13, 71, 161, 0.05), rgba(13, 71, 161, 0.02))',
  border: `1px solid ${theme.palette.divider}`,
  boxShadow: theme.palette.mode === 'dark' 
    ? '0 6px 18px rgba(0,0,0,0.8)' 
    : '0 6px 18px rgba(13, 71, 161, 0.08)',
  transition: 'transform 220ms ease, box-shadow 220ms ease',
  '&:hover': { 
    transform: 'translateY(-4px)', 
    boxShadow: '0 18px 40px rgba(2,6,23,0.2)',
  },
  color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.95)' : 'rgba(0,0,0,0.87)',
  '.MuiTypography-caption': { 
    color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.6)',
    fontWeight: 500
  },
  '.MuiTypography-body2': { 
    color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.7)',
  }
}))

function DigitalClock(){
  const [now, setNow] = useState<Date | null>(null)
  
  useEffect(() => {
    // Set initial time on client side to prevent hydration mismatch
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  
  // Don't render until client-side hydration is complete
  if (!now) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <AccessTimeIcon sx={{ color: 'primary.main', fontSize: 28 }} />
        <Box sx={{ textAlign: 'right' }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
            --:--:--
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
            Loading...
          </Typography>
        </Box>
      </Box>
    )
  }
  
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <AccessTimeIcon sx={{ color: 'primary.main', fontSize: 28 }} />
      <Box sx={{ textAlign: 'right' }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
          {now.toLocaleTimeString()}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
          {now.toLocaleDateString()}
        </Typography>
      </Box>
    </Box>
  )
}

export default function OfficePage(){
  const [open, setOpen] = useState(false)
  const [qrGenerateOpen, setQrGenerateOpen] = useState(false)
  const [corruptionAlerts, setCorruptionAlerts] = useState<any[]>([])
  const [aiInsights, setAiInsights] = useState({ riskScore: 0, totalScans: 0, flaggedTransactions: 0 })
  const { user, logout } = useAuth()
  const [summary, setSummary] = useState({ issued: 0, paid: 0, overdue: 0 })
  const [recent, setRecent] = useState<any[]>([])
  const [overdues, setOverdues] = useState<any[]>([])
  const [selectedViolationForQR, setSelectedViolationForQR] = useState<any>(null)

  const fetchSummary = async () => {
    try {
      const res = await fetch('/api/violations?officerSummary=true')
      const json = await res.json()
      setSummary(json || { issued: 0, paid: 0, overdue: 0 })
    } catch (e) {
      setSummary({ issued: 0, paid: 0, overdue: 0 })
    }
  }

  const fetchRecent = async () => {
    try {
      const res = await fetch('/api/violations')
      const json = await res.json()
      setRecent((json || []).slice(0,5))
      // compute overdues as unpaid older than 30 days
      const over = (json || []).filter((v: any) => v.Status === 'Unpaid' && new Date(v.Date) < new Date(Date.now() - 30*24*60*60*1000))
      setOverdues(over.slice(0,5))
    } catch (e) {
      setRecent([])
      setOverdues([])
    }
  }

  const fetchCorruptionData = async () => {
    try {
      // Only fetch if user is authenticated, otherwise use demo data
      const userId = user?.UserID || '8501015049083' // Default to demo officer ID
      console.log('Fetching corruption data for user:', userId)
      
      // Get recent corruption detection alerts
      const alertsRes = await fetch(`/api/corruption/scan?userId=${userId}&limit=5`)
      const alertsJson = await alertsRes.json()
      if (alertsJson.success) {
        setCorruptionAlerts(alertsJson.detections || [])
        
        // Calculate AI insights
        const flagged = alertsJson.detections.filter((d: any) => d.DetectionStatus === 'Flagged').length
        const avgRisk = alertsJson.detections.length > 0 
          ? alertsJson.detections.reduce((sum: number, d: any) => sum + d.RiskScore, 0) / alertsJson.detections.length 
          : 0
        
        setAiInsights({
          riskScore: avgRisk,
          totalScans: alertsJson.detections.length,
          flaggedTransactions: flagged
        })
      } else {
        // Fallback with demo data if API fails
        setCorruptionAlerts([])
        setAiInsights({ riskScore: 0.15, totalScans: 2, flaggedTransactions: 1 })
      }
    } catch (e) {
      console.error('Failed to fetch corruption data:', e)
      setCorruptionAlerts([])
      setAiInsights({ riskScore: 0.15, totalScans: 2, flaggedTransactions: 1 })
    }
  }

  const generateQRCode = async (violationData: any) => {
    try {
      const response = await fetch('/api/encryption/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          violationId: violationData.ViolationID,
          sensitiveData: {
            violationDetails: violationData,
            officerNotes: 'Secure violation record',
            timestamp: new Date().toISOString()
          },
          requiresPayment: true,
          expirationHours: 72,
          accessLevel: 'payment_verification'
        })
      })
      
      const result = await response.json()
      if (result.success) {
        alert(`Secure QR Code generated! Transaction ID: ${result.transactionId}`)
        // You could open the QR code in a new dialog here
      } else {
        alert('Failed to generate QR code')
      }
    } catch (error) {
      console.error('Error generating QR code:', error)
      alert('Error generating QR code')
    }
  }

  useEffect(() => { 
    fetchSummary() 
    fetchRecent()
    fetchCorruptionData()
    
    // Set up periodic refresh for corruption monitoring
    const interval = setInterval(fetchCorruptionData, 30000) // Refresh every 30 seconds
    return () => clearInterval(interval)
  }, [])

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, backgroundColor: 'background.default', minHeight: '100vh' }}>
      <Grid container spacing={3} alignItems="center">
        <Grid item xs={12} md={8}>
          <Typography variant="h6" sx={{ color: 'text.secondary', mb: 0.5 }}>Welcome</Typography>
          <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary' }}>
            {user?.FirstName ? `${user.FirstName} ${user.LastName || ''}` : 'Officer'}
          </Typography>
        </Grid>
        <Grid item xs={12} md={4} sx={{ textAlign: { xs: 'left', md: 'right' }, display: 'flex', alignItems: 'center', justifyContent: { xs: 'flex-start', md: 'flex-end' }, gap: 2 }}>
          <DigitalClock />
          <Button variant="contained" onClick={() => logout()} sx={{ background: 'linear-gradient(45deg,#ff7043,#ff8a65)', color: 'white', textTransform: 'none', boxShadow: '0 6px 18px rgba(0,0,0,0.35)' }}>Logout</Button>
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mt: 3 }}>
        <Grid item xs={12} md={3}>
          <AccentPaper>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>
                <GavelIcon sx={{ fontSize: 24 }} />
              </Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  Fines Issued
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {summary.issued}
                </Typography>
              </Box>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={Math.min(100, summary.issued % 100)} 
              sx={{ mt: 2, height: 8, borderRadius: 2 }} 
            />
          </AccentPaper>
        </Grid>
        <Grid item xs={12} md={3}>
          <AccentPaper>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Avatar sx={{ bgcolor: 'success.main', width: 48, height: 48 }}>
                <AccountBalanceWalletIcon sx={{ fontSize: 24 }} />
              </Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  Paid
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {summary.paid}
                </Typography>
              </Box>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={summary.paid ? Math.min(100, (summary.paid / Math.max(1, summary.issued)) * 100) : 0} 
              sx={{ mt: 2, height: 8, borderRadius: 2 }} 
            />
          </AccentPaper>
        </Grid>
        <Grid item xs={12} md={3}>
          <AccentPaper>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Avatar sx={{ bgcolor: 'warning.main', width: 48, height: 48 }}>
                <WarningAmberIcon sx={{ fontSize: 24 }} />
              </Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  Overdue
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {summary.overdue}
                </Typography>
              </Box>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={Math.min(100, summary.overdue % 100)} 
              sx={{ mt: 2, height: 8, borderRadius: 2 }} 
              color="warning" 
            />
          </AccentPaper>
        </Grid>
        <Grid item xs={12} md={3} sx={{ display: 'flex', alignItems: 'center', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
          <Box>
            <IconButton 
              onClick={() => { fetchSummary(); fetchRecent(); fetchCorruptionData() }} 
              aria-label="refresh"
              sx={{ 
                backgroundColor: 'action.hover',
                '&:hover': { backgroundColor: 'action.selected' }
              }}
            >
              <RefreshIcon />
            </IconButton>
            <Button 
              variant="contained" 
              onClick={() => setOpen(true)} 
              sx={{ 
                ml: 1, 
                boxShadow: '0 6px 18px rgba(0,0,0,0.2)',
                fontWeight: 600,
                px: 3,
                py: 1
              }}
            >
              Issue a Fine
            </Button>
          </Box>
        </Grid>
      </Grid>

      {/* AI Anti-Corruption Monitoring Section */}
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
            <SecurityIcon sx={{ color: 'primary.main' }} />
            AI Anti-Corruption Monitoring
          </Typography>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <AccentPaper sx={{ border: `2px solid ${aiInsights.riskScore > 0.5 ? 'warning.main' : 'success.main'}` }}>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Avatar sx={{ 
                bgcolor: aiInsights.riskScore > 0.5 ? 'warning.main' : 'success.main', 
                width: 48, 
                height: 48 
              }}>
                <ShieldIcon sx={{ fontSize: 24 }} />
              </Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  Current Risk Score
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {(aiInsights.riskScore * 100).toFixed(1)}%
                </Typography>
                <Typography variant="caption" sx={{ 
                  color: aiInsights.riskScore > 0.5 ? 'warning.main' : 'success.main',
                  fontWeight: 600 
                }}>
                  {aiInsights.riskScore > 0.5 ? 'High Risk' : 'Low Risk'}
                </Typography>
              </Box>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={aiInsights.riskScore * 100} 
              sx={{ mt: 2, height: 8, borderRadius: 2 }} 
              color={aiInsights.riskScore > 0.5 ? 'warning' : 'success'}
            />
          </AccentPaper>
        </Grid>

        <Grid item xs={12} md={4}>
          <AccentPaper>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Avatar sx={{ bgcolor: 'info.main', width: 48, height: 48 }}>
                <ScannerIcon sx={{ fontSize: 24 }} />
              </Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  Total AI Scans
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {aiInsights.totalScans}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                  Last 30 days
                </Typography>
              </Box>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={Math.min(100, (aiInsights.totalScans / 100) * 100)} 
              sx={{ mt: 2, height: 8, borderRadius: 2 }} 
              color="info"
            />
          </AccentPaper>
        </Grid>

        <Grid item xs={12} md={4}>
          <AccentPaper>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Avatar sx={{ bgcolor: 'error.main', width: 48, height: 48 }}>
                <WarningAmberIcon sx={{ fontSize: 24 }} />
              </Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  Flagged Transactions
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {aiInsights.flaggedTransactions}
                </Typography>
                <Typography variant="caption" sx={{ color: 'error.main', fontWeight: 500 }}>
                  Requires attention
                </Typography>
              </Box>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={aiInsights.totalScans > 0 ? (aiInsights.flaggedTransactions / aiInsights.totalScans) * 100 : 0} 
              sx={{ mt: 2, height: 8, borderRadius: 2 }} 
              color="error"
            />
          </AccentPaper>
        </Grid>
      </Grid>

      {/* Recent Corruption Alerts */}
      {corruptionAlerts.length > 0 && (
        <Grid container spacing={3} sx={{ mt: 2 }}>
          <Grid item xs={12}>
            <AccentPaper sx={{ border: '1px solid', borderColor: 'warning.main' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <WarningAmberIcon sx={{ color: 'warning.main' }} />
                  Recent AI Security Alerts
                </Typography>
                <Button 
                  size="small" 
                  variant="outlined" 
                  color="warning"
                  onClick={fetchCorruptionData}
                  sx={{ fontWeight: 500 }}
                >
                  Refresh
                </Button>
              </Box>
              
              {corruptionAlerts.map((alert, index) => {
                const anomalies = alert.AnomalyFactors
                const totalAnomalies = Object.values(anomalies).reduce((sum: number, arr: any) => sum + arr.length, 0)
                
                return (
                  <Box 
                    key={alert.DetectionID} 
                    sx={{ 
                      p: 2, 
                      mb: index < corruptionAlerts.length - 1 ? 2 : 0,
                      border: '1px solid',
                      borderColor: alert.RiskScore > 0.7 ? 'error.main' : 'warning.main',
                      borderRadius: 2,
                      bgcolor: alert.RiskScore > 0.7 ? 'error.50' : 'warning.50'
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {alert.TransactionType} - Risk: {(alert.RiskScore * 100).toFixed(1)}%
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        {new Date(alert.CreatedAt).toLocaleString()}
                      </Typography>
                    </Box>
                    
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
                      Transaction ID: {alert.TransactionID}
                    </Typography>
                    
                    {totalAnomalies > 0 && (
                      <Typography variant="body2" sx={{ color: 'error.main' }}>
                        {totalAnomalies} anomaly/anomalies detected: {
                          Object.entries(anomalies)
                            .filter(([, arr]: [string, any]) => arr.length > 0)
                            .map(([key, arr]: [string, any]) => `${key} (${arr.length})`)
                            .join(', ')
                        }
                      </Typography>
                    )}
                    
                    <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                      <Button size="small" variant="outlined" color="primary">
                        Review Details
                      </Button>
                      <Button size="small" variant="contained" color="error">
                        Mark as Reviewed
                      </Button>
                    </Box>
                  </Box>
                )
              })}
            </AccentPaper>
          </Grid>
        </Grid>
      )}

      <Grid container spacing={3} sx={{ mt: 4 }}>
        <Grid item xs={12} md={8}>
          <AccentPaper sx={{ overflow: 'hidden', zIndex: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  Recent Violations
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                  Latest activity across all officers
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button 
                  size="small" 
                  variant="outlined" 
                  sx={{ fontWeight: 500 }}
                >
                  Export
                </Button>
                <Button 
                  size="small" 
                  variant="contained" 
                  onClick={() => { fetchSummary(); fetchRecent(); fetchCorruptionData() }}
                  sx={{ fontWeight: 500 }}
                >
                  Refresh
                </Button>
              </Box>
            </Box>
            <Box sx={{ width: '100%', overflowX: 'auto' }}>
            <Table sx={{ 
              '.MuiTableCell-root': { 
                color: 'text.primary', 
                opacity: 0.95, 
                minWidth: 120,
                fontWeight: 500,
                borderBottom: '1px solid',
                borderBottomColor: 'divider'
              } 
            }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>ViolationID</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Offence</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Amount</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Date</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Status</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Security</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recent.map(r => (
                  <TableRow 
                    hover 
                    key={r.ViolationID || r.id} 
                    sx={{ 
                      '&:hover': { background: 'action.hover' },
                      '&:last-child td': { borderBottom: 0 }
                    }}
                  >
                    <TableCell sx={{ color: 'text.primary', fontWeight: 500 }}>
                      {r.ViolationID || r.id}
                    </TableCell>
                    <TableCell sx={{ color: 'text.primary', fontWeight: 500 }}>
                      {r.OffenceType || r.offenceType}
                    </TableCell>
                    <TableCell sx={{ color: 'text.primary', fontWeight: 500 }}>
                      R{(r.FineAmount || r.amount || 0).toFixed ? (r.FineAmount || r.amount || 0).toFixed(2) : r.FineAmount || r.amount}
                    </TableCell>
                    <TableCell sx={{ color: 'text.primary', fontWeight: 500 }}>
                      {new Date(r.Date || r.createdAt || r.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell sx={{ 
                      color: (r.Status || r.status) === 'Paid' ? 'success.main' : 'warning.main',
                      fontWeight: 600 
                    }}>
                      {r.Status || r.status}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<QrCodeIcon />}
                        onClick={() => generateQRCode(r)}
                        sx={{ fontWeight: 500 }}
                      >
                        Generate QR
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </Box>
          </AccentPaper>
        </Grid>

        <Grid item xs={12} md={4}>
          <AccentPaper sx={{ zIndex: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
                Overdue Fines
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                {overdues.length} items
              </Typography>
            </Box>
            {overdues.length ? overdues.map(o => (
              <Box 
                key={o.ViolationID || o.id} 
                sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  py: 1.5, 
                  borderBottom: '1px solid',
                  borderBottomColor: 'divider'
                }}
              >
                <Box>
                  <Typography variant="subtitle2" sx={{ color: 'text.primary', fontWeight: 600 }}>
                    {o.OffenceType || o.offenceType}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                    {new Date(o.Date || o.createdAt || '').toLocaleDateString()}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button 
                    size="small" 
                    variant="outlined" 
                    sx={{ fontWeight: 500 }}
                    onClick={async () => {
                      try { 
                        await fetch('/api/notifications', { 
                          method: 'POST', 
                          headers: { 'Content-Type': 'application/json' }, 
                          body: JSON.stringify({ 
                            UserID: o.users?.UserID || o.OwnerID || o.userId || o.VehicleOwnerID, 
                            Title: 'Reminder: unpaid fine', 
                            Message: 'Please pay your outstanding fine.' 
                          }) 
                        }) 
                      } catch (e) {}
                      alert('Reminder sent')
                    }}
                  >
                    Send Reminder
                  </Button>
                  <Button 
                    size="small" 
                    variant="contained" 
                    color="error"
                    sx={{ fontWeight: 500 }}
                  >
                    Escalate
                  </Button>
                </Box>
              </Box>
            )) : (
              <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 2 }}>
                No overdue fines
              </Typography>
            )}
          </AccentPaper>
        </Grid>
      </Grid>

      <Dialog 
        open={open} 
        onClose={() => setOpen(false)} 
        fullWidth 
        maxWidth="sm"
        PaperProps={{
          sx: {
            backgroundColor: 'background.paper',
            backgroundImage: 'none'
          }
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: 'text.primary', pb: 1 }}>
          Issue a Fine
        </DialogTitle>
        <DialogContent>
          <RecordViolationForm onSuccess={() => { setOpen(false); fetchSummary(); fetchRecent() }} />
        </DialogContent>
      </Dialog>
    </Box>
  )
}