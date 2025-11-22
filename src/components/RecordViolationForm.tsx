"use client"

import React, { useEffect, useState } from 'react'
import { Box, TextField, MenuItem, Button, Typography, Paper, Select, FormControl, InputLabel, RadioGroup, Radio, FormControlLabel, Autocomplete, Avatar, Stack, Alert, Snackbar } from '@mui/material'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import AttachFileIcon from '@mui/icons-material/AttachFile'
import { styled } from '@mui/material/styles'

const FormCard = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(3),
  border: `1px solid ${theme.palette.divider}`,
  boxShadow: theme.palette.mode === 'dark' ? '0 8px 30px rgba(0,0,0,0.6)' : '0 8px 30px rgba(13,71,161,0.04)',
  color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.92)' : undefined,
  '.MuiTypography-caption, .MuiTypography-body2': { color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.66)' : undefined }
}))

type Props = {
  officerId?: string
  onSuccess?: () => void
}

// Helper function to get default fine amounts based on offence type
const getDefaultFineAmount = (offenceType: string): number => {
  const defaultFines: Record<string, number> = {
    'Speeding': 500,
    'Red_Light_Violation': 800,
    'Illegal_Parking': 300,
    'Driving_Without_License': 1000,
    'Drunk_Driving': 2000,
    'Other': 400
  }
  return defaultFines[offenceType] || 500
}

export default function RecordViolationForm({ officerId, onSuccess }: Props){
  const [users, setUsers] = useState<any[]>([])
  const [selectedUser, setSelectedUser] = useState<any | null>(null)
  const [userDetails, setUserDetails] = useState<any>(null)
  const [userVehicles, setUserVehicles] = useState<any[]>([])
  const [selectedVehicle, setSelectedVehicle] = useState<any | null>(null)
  const [alert, setAlert] = useState<{type: 'success' | 'error', message: string} | null>(null)
  const [showAlert, setShowAlert] = useState(false)
  const [offenceType, setOffenceType] = useState('Speeding')
  const [description, setDescription] = useState('')
  const [fineAmount, setFineAmount] = useState<number | null>(null)
  const [location, setLocation] = useState('Office - Manual Entry')
  const [infringementOn, setInfringementOn] = useState<'car'|'licence'>('car')
  const [uploadFile, setUploadFile] = useState<any | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/users').then(r => r.json()).then(u => setUsers(u || [])).catch(() => setUsers([]))
  }, [])

  useEffect(() => {
    if (!selectedUser) return setUserDetails(null)
    const found = users.find(u => u.UserID === (selectedUser.UserID || selectedUser))
    setUserDetails(found || selectedUser || null)
  }, [selectedUser, users])

  const handleCreate = async () => {
    console.log('Form state before submission:', {
      selectedUser,
      offenceType,
      description,
      userDetails,
      submitting
    })
    
    if (!selectedUser) {
      setError('Please select a user first')
      return
    }
    if (!offenceType) {
      setError('Please select an offence type')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      // Ensure userId is properly formatted
      const userId = typeof selectedUser === 'object' ? selectedUser.UserID : selectedUser
      console.log('Selected user processing:', { selectedUser, userId })
      
      const payload = { 
        officerId: officerId || '8501015049083', // Default officer ID
        userId: userId,
        vehicleId: selectedVehicle?.VehicleID,
        offenceType, 
        description: description || `${offenceType} violation recorded by officer`, 
        date: new Date().toISOString(),
        location: 'Office - Manual Entry',
        fineAmount: fineAmount || getDefaultFineAmount(offenceType)
      }
      
      console.log('Sending violation payload:', payload)
      
      if (uploadFile) payload.evidence = { fileName: uploadFile.name, url: 'https://example.local/files/' + uploadFile.name }
      const res = await fetch('/api/violations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const json = await res.json()
      console.log('Violation creation response:', { status: res.status, response: json })
      
      if (res.ok) {
        setError(null)
        
        // Reset form
        setSelectedUser(null)
        setSelectedVehicle(null)
        setUserVehicles([])
        setDescription('')
        setUploadFile(null)
        setOffenceType('Speeding')
        setFineAmount(null)
        setLocation('Office - Manual Entry')
        
        // Show success alert
        setAlert({
          type: 'success',
          message: `Violation recorded successfully! Violation ID: ${json.ViolationID || 'N/A'}. User has been notified.`
        })
        setShowAlert(true)
        
        if (onSuccess) onSuccess()
      } else {
        const errorMsg = json?.error || `Failed to create violation (${res.status})`
        console.error('Violation creation failed:', errorMsg)
        setError(errorMsg)
        
        // Show error alert
        setAlert({
          type: 'error',
          message: `Failed to create violation: ${errorMsg}`
        })
        setShowAlert(true)
      }
    } catch (err) {
      console.error('Network error creating violation:', err)
      const errorMsg = `Network error: ${err instanceof Error ? err.message : 'Unable to create violation'}`
      setError(errorMsg)
      
      // Show error alert
      setAlert({
        type: 'error',
        message: 'Network error occurred while creating violation. Please try again.'
      })
      setShowAlert(true)
    } finally { setSubmitting(false) }
  }

  return (
    <FormCard>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      <FormControl fullWidth sx={{ mb: 2 }}>
        <Autocomplete
          options={users}
          getOptionLabel={(opt: any) => `${opt.UserID} — ${opt.FirstName} ${opt.LastName}`}
          value={selectedUser}
          onChange={(_e, v) => setSelectedUser(v)}
          renderOption={(props, option) => {
            const { key, ...otherProps } = props
            return (
              <Box component="li" key={key} {...otherProps} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <Avatar sx={{ width: 28, height: 28 }}>{(option.FirstName || '?')[0]}</Avatar>
                <Box>
                  <Typography variant="body2">{option.FirstName} {option.LastName}</Typography>
                  <Typography variant="caption" color="text.secondary">ID: {option.UserID}</Typography>
                </Box>
              </Box>
            )
          }}
          renderInput={(params) => <TextField {...params} label="Search user by name or ID" />}
        />
      </FormControl>

      {userDetails && (
        <Box sx={{ mb: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
          <Avatar sx={{ bgcolor: 'primary.main' }}>{(userDetails.FirstName || '?')[0]}</Avatar>
          <Box>
            <Typography variant="subtitle1">{userDetails.FirstName} {userDetails.LastName}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>{userDetails.Email}</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>ID: {userDetails.UserID}</Typography>
          </Box>
        </Box>
      )}

      {/* Vehicle Selection */}
      {userVehicles.length > 0 && (
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel id="vehicle-select">Select Vehicle</InputLabel>
          <Select 
            labelId="vehicle-select" 
            value={selectedVehicle?.VehicleID || ''} 
            label="Select Vehicle" 
            onChange={(e) => {
              const vehicle = userVehicles.find(v => v.VehicleID === e.target.value)
              setSelectedVehicle(vehicle)
            }}
          >
            {userVehicles.map((vehicle) => (
              <MenuItem key={vehicle.VehicleID} value={vehicle.VehicleID}>
                {vehicle.RegistrationNumber} - {vehicle.Make} {vehicle.Model} ({vehicle.Year})
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      {selectedVehicle && (
        <Box sx={{ mb: 2, p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
          <Typography variant="subtitle2">Selected Vehicle:</Typography>
          <Typography variant="body2">
            <strong>{selectedVehicle.RegistrationNumber}</strong> - {selectedVehicle.Make} {selectedVehicle.Model} ({selectedVehicle.Year})
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Color: {selectedVehicle.Color || 'Not specified'}
          </Typography>
        </Box>
      )}

      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel id="offence-select">Offence Type</InputLabel>
        <Select labelId="offence-select" value={offenceType} label="Offence Type" onChange={(e) => setOffenceType(e.target.value)}>
          <MenuItem value="Speeding">Speeding</MenuItem>
          <MenuItem value="Red_Light_Violation">Red Light Violation</MenuItem>
          <MenuItem value="Illegal_Parking">Illegal Parking</MenuItem>
          <MenuItem value="Driving_Without_License">Driving Without License</MenuItem>
          <MenuItem value="Drunk_Driving">Drunk Driving</MenuItem>
          <MenuItem value="Other">Other</MenuItem>
        </Select>
      </FormControl>

      {/* Fine Amount */}
      <TextField
        fullWidth
        label="Fine Amount (R)"
        type="number"
        value={fineAmount || ''}
        onChange={(e) => setFineAmount(e.target.value ? Number(e.target.value) : null)}
        placeholder="e.g. 500"
        helperText="Enter the fine amount in Rands. Leave empty for default amount based on offence type."
        inputProps={{ min: 0, max: 50000, step: 50 }}
        sx={{ mb: 2 }}
      />

  <TextField fullWidth multiline minRows={3} value={description} onChange={(e) => setDescription(e.target.value)} label="Description / Notes" sx={{ mb: 2 }} placeholder="Describe the offence, location, speed recorded (km/h), camera ID, or any witness details" />

      <RadioGroup row value={infringementOn} onChange={(e) => setInfringementOn(e.target.value as any)} sx={{ mb: 2 }}>
        <FormControlLabel value="car" control={<Radio />} label="Car" />
        <FormControlLabel value="licence" control={<Radio />} label="Licence" />
      </RadioGroup>

      <Box sx={{ mb: 2 }}>
        <input id="evidence-file" type="file" style={{ display: 'none' }} onChange={(e: any) => setUploadFile(e.target.files?.[0] || null)} />
        <label htmlFor="evidence-file">
          <Button component="span" variant="outlined" startIcon={<AttachFileIcon />}>{uploadFile ? uploadFile.name : 'Attach evidence (photo / pdf)'}</Button>
        </label>
      </Box>

      <Stack direction="row" spacing={2} justifyContent="flex-end">
        <Button variant="text" onClick={() => { setSelectedUser(null); setDescription(''); setUploadFile(null); setFineAmount(null); setLocation('Office - Manual Entry'); setOffenceType('Speeding') }}>Reset</Button>
        <Button variant="contained" disabled={submitting || !selectedUser} onClick={handleCreate}>{submitting ? 'Saving…' : 'Create Violation'}</Button>
      </Stack>
      
      {/* Alert Snackbar */}
      <Snackbar 
        open={showAlert} 
        autoHideDuration={6000} 
        onClose={() => setShowAlert(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setShowAlert(false)} 
          severity={alert?.type || 'info'} 
          sx={{ width: '100%' }}
        >
          {alert?.message}
        </Alert>
      </Snackbar>
    </FormCard>
  )
}
