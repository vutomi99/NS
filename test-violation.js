// Test script to create a violation linked to a user
// This simulates an officer creating a violation in the office dashboard

const testViolation = {
  userId: 1, // Assuming user with ID 1 exists
  offenceType: 'Speeding',
  location: 'Main Road, Johannesburg',
  fineAmount: 500,
  description: 'Exceeded speed limit by 20km/h',
  date: new Date().toISOString()
}

fetch('http://localhost:3000/api/violations', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(testViolation)
})
.then(response => response.json())
.then(data => {
  console.log('Test violation created:', data)
})
.catch(error => {
  console.error('Error:', error)
})