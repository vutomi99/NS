"use client"

import React, { useEffect, useState } from 'react'
import { Box, TextField, MenuItem, Button, Typography, Paper, Select, FormControl, InputLabel, RadioGroup, Radio, FormControlLabel } from '@mui/material'

export default function RecordViolationPage(){
  const [users, setUsers] = useState<any[]>([])
  const [selectedUser, setSelectedUser] = useState<string | null>(null)
  const [userDetails, setUserDetails] = useState<any>(null)
  const [offenceType, setOffenceType] = useState('Speeding')
  const [description, setDescription] = useState('')
  const [infringementOn, setInfringementOn] = useState<'car'|'licence'>('car')
  const [uploadFile, setUploadFile] = useState<any | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetch('/api/users').then(r => r.json()).then(u => setUsers(u || [])).catch(() => setUsers([]))
  }, [])

  useEffect(() => {
    if (!selectedUser) return setUserDetails(null)
    const found = users.find(u => u.UserID === selectedUser)
    setUserDetails(found || null)
  }, [selectedUser, users])

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5">Record Violation</Typography>
      <Paper sx={{ p: 2, mt: 2 }}>
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel id="user-select-label">Select User (by ID)</InputLabel>
          <Select labelId="user-select-label" value={selectedUser || ''} label="Select User (by ID)" onChange={(e) => setSelectedUser(e.target.value)}>
            <MenuItem value="">-- select --</MenuItem>
            {users.map(u => (
              <MenuItem key={u.UserID} value={u.UserID}>{u.UserID} — {u.FirstName} {u.LastName}</MenuItem>
            ))}
          </Select>
        </FormControl>

        {userDetails && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle1">Selected User</Typography>
            <Typography variant="body2">{userDetails.FirstName} {userDetails.LastName} — {userDetails.Email}</Typography>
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

        <TextField fullWidth multiline minRows={3} value={description} onChange={(e) => setDescription(e.target.value)} label="Description / Notes" sx={{ mb: 2 }} />

        <RadioGroup row value={infringementOn} onChange={(e) => setInfringementOn(e.target.value as any)} sx={{ mb: 2 }}>
          <FormControlLabel value="car" control={<Radio />} label="Car" />
          <FormControlLabel value="licence" control={<Radio />} label="Licence" />
        </RadioGroup>

        <Box sx={{ mb: 2 }}>
          <input type="file" onChange={(e: any) => setUploadFile(e.target.files?.[0] || null)} />
        </Box>

        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="contained" disabled={submitting || !selectedUser} onClick={async () => {
            if (!selectedUser) return
            setSubmitting(true)
            try {
              const payload: any = { officerId: '8501015049083', userId: selectedUser, offenceType, description, infringementOn, date: new Date().toISOString() }
              if (uploadFile) payload.evidence = { fileName: uploadFile.name, url: 'https://example.local/files/' + uploadFile.name }
              const res = await fetch('/api/violations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
              const json = await res.json()
              if (res.ok) alert('Violation recorded')
              else alert(json?.error || 'Error')
            } catch (err) {
              alert('Error creating violation')
            } finally { setSubmitting(false) }
          }}>Create Violation</Button>
        </Box>
      </Paper>
    </Box>
  )
}
