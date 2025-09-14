"use client"

import React, { useEffect, useState } from 'react'
import { Box, TextField, MenuItem, Button, Typography, Paper, Select, FormControl, InputLabel, RadioGroup, Radio, FormControlLabel, Autocomplete, Avatar, Stack } from '@mui/material'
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

export default function RecordViolationForm({ officerId, onSuccess }: Props){
  const [users, setUsers] = useState<any[]>([])
  const [selectedUser, setSelectedUser] = useState<any | null>(null)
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
    const found = users.find(u => u.UserID === (selectedUser.UserID || selectedUser))
    setUserDetails(found || selectedUser || null)
  }, [selectedUser, users])

  const handleCreate = async () => {
    if (!selectedUser) return alert('Select a user')
    setSubmitting(true)
    try {
      const payload: any = { officerId: officerId || null, userId: selectedUser, offenceType, description, infringementOn, date: new Date().toISOString() }
      if (uploadFile) payload.evidence = { fileName: uploadFile.name, url: 'https://example.local/files/' + uploadFile.name }
      const res = await fetch('/api/violations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const json = await res.json()
      if (res.ok) {
        alert('Violation recorded')
        setSelectedUser(null)
        setDescription('')
        setUploadFile(null)
        if (onSuccess) onSuccess()
      } else {
        alert(json?.error || 'Error')
      }
    } catch (err) {
      alert('Error creating violation')
    } finally { setSubmitting(false) }
  }

  return (
    <FormCard>
      <FormControl fullWidth sx={{ mb: 2 }}>
        <Autocomplete
          options={users}
          getOptionLabel={(opt: any) => `${opt.UserID} — ${opt.FirstName} ${opt.LastName}`}
          value={selectedUser}
          onChange={(_e, v) => setSelectedUser(v)}
          renderOption={(props, option) => (
            <Box component="li" {...props} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Avatar sx={{ width: 28, height: 28 }}>{(option.FirstName || '?')[0]}</Avatar>
              <Box>
                <Typography variant="body2">{option.FirstName} {option.LastName}</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>{option.UserID}</Typography>
              </Box>
            </Box>
          )}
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

  <TextField fullWidth multiline minRows={3} value={description} onChange={(e) => setDescription(e.target.value)} label="Description / Notes" sx={{ mb: 2 }} placeholder="Describe the offence, location, speed recorded, camera ID, or any witness details" />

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
        <Button variant="text" onClick={() => { setSelectedUser(null); setDescription(''); setUploadFile(null) }}>Reset</Button>
        <Button variant="contained" disabled={submitting || !selectedUser} onClick={handleCreate}>{submitting ? 'Saving…' : 'Create Violation'}</Button>
      </Stack>
    </FormCard>
  )
}
