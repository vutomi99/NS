"use client"

import * as React from 'react'
import { useEffect, useState } from 'react'
import { Box, Typography, Paper, Grid, Card, CardContent, Avatar, Divider, Stack, IconButton, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Checkbox, List, ListItem, ListItemText, FormControlLabel, Table, TableHead, TableRow, TableCell, TableBody } from '@mui/material'
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar'
import EventBusyIcon from '@mui/icons-material/EventBusy'
import DescriptionIcon from '@mui/icons-material/Description'
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn'
import NotificationsIcon from '@mui/icons-material/Notifications'
import useAuth from '@/hooks/useAuth'

type Vehicle = {
  VehicleID: number
  RegistrationNumber: string
  Make: string
  Model?: string
  Year?: number
  RegistrationDiscExpiry?: string
}

export default function UserPage(){
  const { user } = useAuth()
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [finesOpen, setFinesOpen] = useState(false)
  const [finesForVehicle, setFinesForVehicle] = useState<any | null>(null)
  const [notifications, setNotifications] = useState<any[]>([])
  const [notesOpen, setNotesOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadTarget, setUploadTarget] = useState<Vehicle | null>(null)
  const [selectedFile, setSelectedFile] = useState<any | null>(null)
  const [selectingFines, setSelectingFines] = useState(false)
  const [selectedFineIds, setSelectedFineIds] = useState<Array<number | string>>([])
  const [regNumber, setRegNumber] = useState('')
  const [regMake, setRegMake] = useState('')
  const [regModel, setRegModel] = useState('')
  const [regYear, setRegYear] = useState('')
  const [regError, setRegError] = useState<string | null>(null)
  const [regSubmitting, setRegSubmitting] = useState(false)

  useEffect(() => {
    if (!user?.UserID) return
    setLoading(true)
    fetch(`/api/vehicles?ownerId=${user.UserID}`)
      .then(r => r.json())
      .then(data => {
        if (data?.error) setError(data.error)
        else setVehicles(data)
      })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false))
    // fetch notifications
  }, [user?.UserID])

  // Small summary calculations
  const vehicleCount = vehicles?.length || 0
  const unpaidFines = 0 // placeholder - hook this to /api/violations in the future

  const parseFines = (data: any) => {
    if (!data) return []
    // sample shape: [{ id, plate, offenceType, amount, status }]
    if (Array.isArray(data) && data.length && data[0].id) {
      return data.map((d: any) => ({ id: d.id, offence: d.offenceType, amount: d.amount, status: d.status }))
    }
    // prisma shape: ViolationID, OffenceType, FineAmount, Status
    if (Array.isArray(data) && data.length && data[0].ViolationID) {
      return data.map((d: any) => ({ id: d.ViolationID, offence: d.OffenceType, amount: d.FineAmount, status: d.Status, plate: d.vehicles?.RegistrationNumber || null, date: d.Date }))
    }
    return []
  }

  return (
    <Box sx={{ p: 4, background: 'linear-gradient(180deg, #081226 0%, #0b1b2b 100%)', minHeight: '100vh' }}>
      <Paper sx={{ p: 3, mb: 3, background: 'linear-gradient(90deg,#0f172a,#071021)', color: 'white' }} elevation={6}>
        <Grid container alignItems="center" spacing={2}>
          <Grid item>
            <Avatar sx={{ bgcolor: '#ff8a65', width: 64, height: 64 }}>
              <DirectionsCarIcon />
            </Avatar>
          </Grid>
          <Grid item xs>
            <Typography variant="h5">Welcome back, {user?.FirstName || 'User'}</Typography>
            <Typography variant="body2" sx={{ opacity: 0.8 }}>{user?.UserID || ''}</Typography>
          </Grid>
          <Grid item>
            <Stack direction="row" spacing={1} alignItems="center">
              <Paper sx={{ px: 2, py: 1, background: 'linear-gradient(45deg,#2196f3,#21cbf3)', color: 'white' }}>
                <Typography variant="subtitle2">Vehicles</Typography>
                <Typography variant="h6">{vehicleCount}</Typography>
              </Paper>
              <Paper sx={{ px: 2, py: 1, background: 'linear-gradient(45deg,#ff7043,#ffb74d)', color: 'white' }}>
                <Typography variant="subtitle2">Unpaid Fines</Typography>
                <Typography variant="h6">{unpaidFines}</Typography>
              </Paper>
              <Button variant="contained" sx={{ background: 'linear-gradient(45deg,#ff7043,#ff8a65)', color: 'white', textTransform: 'none', boxShadow: '0 6px 18px rgba(0,0,0,0.35)' }} onClick={async () => {
                if (!user?.UserID) return
                setLoading(true)
                try {
                  const res = await fetch(`/api/violations?idNumber=${user.UserID}`)
                  const data = await res.json()
                  const parsed = parseFines(data)
                  setFinesForVehicle({ vehicle: null, fines: parsed })
                  setSelectingFines(true)
                  setFinesOpen(true)
                } catch (e) {
                  setFinesForVehicle({ vehicle: null, fines: [] })
                  setSelectingFines(true)
                  setFinesOpen(true)
                } finally { setLoading(false) }
              }}>View My Fines</Button>

              {/* Notification bell */}
              <Box sx={{ position: 'relative' }}>
                <IconButton onClick={() => setNotesOpen(prev => !prev)} sx={{ color: 'white' }}>
                  <NotificationsIcon />
                </IconButton>
                {notifications && notifications.filter(n => !n.IsRead).length > 0 && (
                  <Box sx={{ position: 'absolute', right: 4, top: 4, bgcolor: 'error.main', width: 18, height: 18, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 12 }}>{notifications.filter(n => !n.IsRead).length}</Box>
                )}
                {notesOpen && (
                  <Paper sx={{ position: 'absolute', right: 0, mt: 1, width: 320, maxHeight: 360, overflow: 'auto', p: 1 }} elevation={6}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>Notifications</Typography>
                    {notifications.length ? notifications.map(n => (
                      <Box key={n.NotificationID} sx={{ p: 1, borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }} onClick={async () => {
                        try {
                          await fetch('/api/notifications', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ NotificationID: n.NotificationID }) })
                        } catch (e) {
                          // ignore
                        }
                        // mark locally
                        setNotifications(prev => prev.map(pn => pn.NotificationID === n.NotificationID ? { ...pn, IsRead: true } : pn))
                      }}>
                        <Typography variant="subtitle2">{n.Title}</Typography>
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>{n.Message}</Typography>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>{new Date(n.SentAt).toLocaleString()}</Typography>
                      </Box>
                    )) : <Typography variant="body2">No notifications</Typography>}
                  </Paper>
                )}
              </Box>
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      <Box sx={{ mb: 2 }}>
        <Typography variant="h6" sx={{ color: 'white', mb: 1 }}>Your Vehicles</Typography>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>View registration, make and registration disc expiry below.</Typography>
      </Box>

      {loading && <Paper sx={{ p: 2 }}>Loading vehicles...</Paper>}
      {error && <Paper sx={{ p: 2, color: 'error.main' }}>{error}</Paper>}

      <Grid container spacing={2}>
        {(vehicles || []).map(v => (
          <Grid item xs={12} sm={6} md={4} key={v.VehicleID}>
            <Card sx={{ minHeight: 180, background: 'linear-gradient(135deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))', color: 'white' }}>
              <CardContent>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Avatar sx={{ bgcolor: '#3f51b5' }}>
                    <DirectionsCarIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{v.Make} {v.Model || ''}</Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>{v.RegistrationNumber}</Typography>
                  </Box>
                </Stack>

                <Divider sx={{ my: 1, borderColor: 'rgba(255,255,255,0.06)' }} />

                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Registration Disc Expiry</Typography>
                    <Typography variant="body2">{v.RegistrationDiscExpiry || 'Unknown'}</Typography>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                        Status:
                      </Typography>
                      <Paper sx={{ px: 1, bgcolor: v.RegistrationDiscExpiry && new Date(v.RegistrationDiscExpiry) > new Date() ? 'rgba(67,160,71,0.16)' : 'rgba(244,67,54,0.12)', color: 'white' }}>
                        <Typography variant="caption" sx={{ color: v.RegistrationDiscExpiry && new Date(v.RegistrationDiscExpiry) > new Date() ? 'success.main' : 'error.main' }}>
                          {v.RegistrationDiscExpiry && new Date(v.RegistrationDiscExpiry) > new Date() ? 'Roadworthy' : 'Expired'}
                        </Typography>
                      </Paper>
                    </Stack>
                  </Box>

                  <Stack direction="column" spacing={1} alignItems="flex-end">
                    <Button size="small" variant="outlined" startIcon={<EventBusyIcon />} sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.12)' }} onClick={async () => {
                      // view fines
                      try {
                        const res = await fetch(`/api/violations?ownerId=${user?.UserID}&vehicleId=${v.VehicleID}`)
                        const data = await res.json()
                        const parsed = parseFines(data)
                        // open fines dialog
                        setFinesForVehicle({ vehicle: v, fines: parsed })
                      } catch (e) {
                        setFinesForVehicle({ vehicle: v, fines: [] })
                      }
                      setFinesOpen(true)
                    }}>
                      View Fines
                    </Button>

                    <Button size="small" variant="outlined" startIcon={<DescriptionIcon />} sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.12)' }} onClick={() => {
                      // open upload dialog
                      setUploadTarget(v)
                      setUploadOpen(true)
                    }}>
                      Upload Doc
                    </Button>

                    {/* Pay Now for expired discs */}
                    {!v.RegistrationDiscExpiry || new Date(v.RegistrationDiscExpiry) <= new Date() ? (
                      <Button size="small" variant="contained" startIcon={<MonetizationOnIcon />} onClick={async () => {
                        // create payment
                        const res = await fetch('/api/payments/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vehicleId: v.VehicleID, amount: 200, userId: user?.UserID }) })
                        const json = await res.json()
                        if (json?.paymentUrl) window.open(json.paymentUrl, '_blank')
                      }}>
                        Pay Now
                      </Button>
                    ) : null}
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}

        {vehicles && vehicles.length === 0 && (
            <Grid item xs={12}>
              <Paper sx={{ p: 3 }}>
                <Typography>No vehicles found for your account.</Typography>
                <Box sx={{ mt: 2 }}>
                  <Paper sx={{ p: 2, background: 'rgba(255,255,255,0.02)' }}>
                    <Typography variant="subtitle1">Vehicle registration is managed by traffic offices</Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>If you should have a vehicle linked to your account ask an administrator or visit your local traffic office. For this demo, seeded users already have vehicles linked.</Typography>
                  </Paper>
                </Box>
              </Paper>
            </Grid>
          )}
      </Grid>
      
      {/* Fines dialog */}
      <Dialog open={!!(finesOpen)} onClose={() => { setFinesOpen(false); setSelectingFines(false); setSelectedFineIds([]) }} fullWidth maxWidth="md">
        <DialogTitle>Fines</DialogTitle>
        <DialogContent>
          {/* If selecting fines (user clicked Pay your fines), show selectable list */}
          {selectingFines ? (
            <Box sx={{ width: '100%', overflowX: 'auto' }}>
              <Typography variant="h6" sx={{ mb: 1 }}>Select fines to pay</Typography>
              <Table sx={{ minWidth: 900 }}>
                <TableHead>
                  <TableRow sx={{ background: 'rgba(255,255,255,0.03)' }}>
                    <TableCell sx={{ width: 56 }} />
                    <TableCell sx={{ fontWeight: 700 }}>Fine ID</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Offence</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Amount (ZAR)</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Vehicle / Licence</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(finesForVehicle?.fines || []).map((f: any) => {
                    const id = f.id ?? f.ViolationID
                    const checked = selectedFineIds.includes(id)
                    const amount = Number(f.amount ?? f.FineAmount ?? 0)
                    return (
                      <TableRow key={id} hover sx={{ 'td': { py: 1.25 } }}>
                        <TableCell>
                          <Checkbox checked={checked} onChange={() => setSelectedFineIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])} />
                        </TableCell>
                        <TableCell>{id}</TableCell>
                        <TableCell>{f.offence || f.OffenceType}</TableCell>
                        <TableCell>R{amount.toFixed(2)}</TableCell>
                        <TableCell>{f.plate || f.RegistrationNumber || 'Licence'}</TableCell>
                        <TableCell>{(f.date || f.Date || '').toString()}</TableCell>
                        <TableCell>{f.status || f.Status}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </Box>
          ) : (
            // Normal fines view
            <Box>
              {finesForVehicle?.fines?.length ? finesForVehicle.fines.map((f: any) => (
                <Box key={f.id || f.ViolationID} sx={{ mb: 1 }}>
                  <Typography variant="subtitle2">{f.offence || f.OffenceType} - R{f.amount || f.FineAmount}</Typography>
                  <Typography variant="body2">{f.location || f.Location || ''} — {f.date || f.Date || ''}</Typography>
                </Box>
              )) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Typography>No fines found for this vehicle.</Typography>
                  <Button variant="contained" onClick={async () => {
                    // fetch all unpaid fines for user and let them select
                    try {
                      const res = await fetch(`/api/violations?ownerId=${user?.UserID}`)
                      const data = await res.json()
                      const parsed = parseFines(data)
                      setFinesForVehicle({ vehicle: null, fines: parsed })
                      setSelectingFines(true)
                    } catch (e) {
                      setFinesForVehicle({ vehicle: null, fines: [] })
                      setSelectingFines(true)
                    }
                  }}>Pay your fines</Button>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {selectingFines ? (
            <>
              <Button onClick={() => { setSelectingFines(false); setSelectedFineIds([]) }}>Cancel</Button>
              <Box sx={{ flex: '1 0 auto', textAlign: 'left', pl: 2 }}>
                <Typography variant="subtitle2">Total: R{(finesForVehicle?.fines || []).filter((f: any) => selectedFineIds.includes(f.id ?? f.ViolationID)).reduce((sum: number, f: any) => sum + Number(f.amount ?? f.FineAmount ?? 0), 0)}</Typography>
              </Box>
              <Button disabled={!selectedFineIds.length} onClick={async () => {
                // Pay selected fines
                if (!selectedFineIds.length) return
                const res = await fetch('/api/payments/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: user?.UserID, fines: selectedFineIds }) })
                const json = await res.json()
                if (json?.paymentUrl) window.open(json.paymentUrl, '_blank')
                setFinesOpen(false)
                setSelectingFines(false)
                setSelectedFineIds([])
              }} variant="contained">Pay Selected</Button>
            </>
          ) : (
            <Button onClick={() => { setFinesOpen(false); setSelectingFines(false); setSelectedFineIds([]) }}>Close</Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Upload dialog */}
      <Dialog open={!!uploadOpen} onClose={() => setUploadOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Upload Document</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 1 }}>Choose a document to upload for vehicle review.</Typography>
          <TextField type="file" fullWidth onChange={(e: any) => setSelectedFile(e.target.files?.[0])} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadOpen(false)}>Cancel</Button>
          <Button onClick={async () => {
            if (!uploadTarget || !selectedFile) return
            // In a real app you'd upload to S3 or similar, then send metadata
            const body = { fileName: selectedFile.name, fileType: selectedFile.type, url: 'https://example.local/files/' + selectedFile.name }
            await fetch(`/api/vehicles/${uploadTarget.VehicleID}/documents`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
            setUploadOpen(false)
          }}>
            Upload
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
