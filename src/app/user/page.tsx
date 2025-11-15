'use client'

import React, { useState, useEffect } from 'react'
import { 
  Box, Paper, Typography, Grid, Card, CardContent, Stack, Button, Avatar, 
  IconButton, List, ListItem, ListItemText, ListItemIcon, ListItemSecondaryAction, 
  Chip, Alert, Badge, Divider 
} from '@mui/material'
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar'
import NotificationsIcon from '@mui/icons-material/Notifications'
import ReceiptIcon from '@mui/icons-material/Receipt'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import SecurityIcon from '@mui/icons-material/Security'
import PaymentIcon from '@mui/icons-material/Payment'
import { useAuth } from '@/hooks/useAuth'
import PaymentModal from '@/components/PaymentModal'

interface Notification {
  NotificationID: number
  Title: string
  Message: string
  SentAt: string
  IsRead: boolean
  violationData?: {
    transactionId?: string
    amount?: number
    location?: string
    canPay?: boolean
    isPaid?: boolean
  }
}

export default function UserDashboard() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [paymentModalOpen, setPaymentModalOpen] = useState(false)
  const [selectedViolation, setSelectedViolation] = useState<any>(null)

  useEffect(() => {
    if (!user?.UserID) {
      setLoading(false)
      return
    }

    fetch(`/api/notifications?userId=${user.UserID}`)
      .then(response => {
        if (!response.ok) {
          throw new Error('Failed to fetch notifications')
        }
        return response.json()
      })
      .then(data => {
        setNotifications(data || [])
        setError(null)
      })
      .catch(err => {
        setError(err.message || 'Failed to load notifications')
      })
      .finally(() => setLoading(false))
  }, [user])

  const handlePayViolation = (violationData: any) => {
    setSelectedViolation(violationData)
    setPaymentModalOpen(true)
  }

  const handlePaymentSuccess = () => {
    // Refresh notifications to update payment status
    if (user?.UserID) {
      fetch(`/api/notifications?userId=${user.UserID}`)
        .then(response => response.json())
        .then(data => setNotifications(data || []))
        .catch(err => console.error('Failed to refresh notifications:', err))
    }
  }

  const unreadCount = notifications.filter(n => !n.IsRead).length

  if (loading && notifications.length === 0) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography>Loading your notifications...</Typography>
      </Box>
    )
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Welcome back, {user?.FirstName || 'User'}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage your traffic violations and payments
        </Typography>
      </Box>

      {/* Quick Stats */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Badge badgeContent={unreadCount} color="error">
                  <NotificationsIcon color="primary" sx={{ fontSize: 40 }} />
                </Badge>
                <Box sx={{ ml: 2 }}>
                  <Typography variant="h6">{notifications.length}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Notifications
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <ReceiptIcon color="warning" sx={{ fontSize: 40 }} />
                <Box sx={{ ml: 2 }}>
                  <Typography variant="h6">
                    {notifications.filter(n => n.violationData?.canPay).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Pending Payments
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <CheckCircleIcon color="success" sx={{ fontSize: 40 }} />
                <Box sx={{ ml: 2 }}>
                  <Typography variant="h6">
                    {notifications.filter(n => n.violationData?.isPaid).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Paid Violations
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <SecurityIcon color="info" sx={{ fontSize: 40 }} />
                <Box sx={{ ml: 2 }}>
                  <Typography variant="h6">
                    {notifications.filter(n => n.violationData?.isPaid).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Evidence Available
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Notifications List */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
          <NotificationsIcon sx={{ mr: 1 }} />
          Your Traffic Violations
          {unreadCount > 0 && (
            <Badge badgeContent={unreadCount} color="error" sx={{ ml: 2 }} />
          )}
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {notifications.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <CheckCircleIcon sx={{ fontSize: 60, color: 'success.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              No Traffic Violations
            </Typography>
            <Typography variant="body2" color="text.secondary">
              You have a clean driving record! Keep up the good work.
            </Typography>
          </Box>
        ) : (
          <List>
            {notifications.map((notification, index) => (
              <React.Fragment key={notification.NotificationID}>
                <ListItem
                  sx={{
                    bgcolor: notification.IsRead ? 'transparent' : 'action.hover',
                    borderRadius: 1,
                    mb: 1
                  }}
                >
                  <ListItemIcon>
                    {notification.violationData?.isPaid ? (
                      <CheckCircleIcon color="success" />
                    ) : (
                      <ReceiptIcon color="error" />
                    )}
                  </ListItemIcon>
                  
                  <ListItemText
                    primary={
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '1.1rem', fontWeight: 500 }}>
                          {notification.Title}
                        </span>
                        {notification.violationData?.isPaid ? (
                          <Chip label="PAID" color="success" size="small" />
                        ) : (
                          <Chip label="UNPAID" color="error" size="small" />
                        )}
                      </span>
                    }
                    secondary={
                      <span>
                        <span style={{ display: 'block', marginBottom: '4px' }}>
                          {notification.Message}
                        </span>
                        <span style={{ display: 'block', fontSize: '0.75rem', opacity: 0.7 }}>
                          {new Date(notification.SentAt).toLocaleDateString()} - 
                          Transaction ID: {notification.violationData?.transactionId}
                        </span>
                      </span>
                    }
                  />
                  
                  <ListItemSecondaryAction>
                    <Stack direction="row" spacing={1}>
                      {notification.violationData?.isPaid ? (
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<SecurityIcon />}
                          onClick={() => {
                            window.open(`/violation/evidence?id=${notification.violationData?.transactionId}`, '_blank')
                          }}
                        >
                          View Evidence
                        </Button>
                      ) : notification.violationData?.canPay ? (
                        <Button
                          variant="contained"
                          size="small"
                          startIcon={<PaymentIcon />}
                          onClick={() => handlePayViolation(notification.violationData)}
                        >
                          Pay R{notification.violationData?.amount}
                        </Button>
                      ) : null}
                    </Stack>
                  </ListItemSecondaryAction>
                </ListItem>
                {index < notifications.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        )}
      </Paper>

      {/* Payment Modal */}
      <PaymentModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        violation={selectedViolation}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </Box>
  )
}