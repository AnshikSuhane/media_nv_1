import React, { useState } from 'react';
import axios from 'axios';

function App() {
  const [newDb, setNewDb] = useState('');
  const [sourceDb, setSourceDb] = useState('');
  const [targetDb, setTargetDb] = useState(''); // Added for custom migration naming
  const [status, setStatus] = useState('');
  const [isVerified, setIsVerified] = useState(false); // Controls visibility

  // Helper to handle axios errors safely
  const getErrorMessage = (err) => {
    return err.response?.data?.error || err.message || "Connection to server failed";
  };

  // 1. Create New Database
  const handleCreate = async () => {
    if (!newDb) return setStatus("Please enter a name");
    try {
      setStatus("Creating...");
      const res = await axios.post('http://localhost:5000/api/create', { name: newDb });
      setStatus(res.data.message);
      setNewDb(''); // Clear input
    } catch (err) {
      setStatus("Error: " + getErrorMessage(err));
    }
  };

  // 2. Verify Existing Database
  const handleVerify = async () => {
    if (!sourceDb) return setStatus("Please enter a source database name");
    try {
      setStatus("Verifying...");
      // Using the endpoint you added to server.js: /check-database?name=xxx
      const res = await axios.get(`http://localhost:5000/check-database?name=${sourceDb}`);
      
      if (res.data.exists) {
        setIsVerified(true);
        setStatus(`Database "${sourceDb}" verified. You can now migrate it.`);
      } else {
        setIsVerified(false);
        setStatus("Error: Database does not exist.");
      }
    } catch (err) {
      setIsVerified(false);
      setStatus("Error: " + getErrorMessage(err));
    }
  };

  // 3. Migrate (Clone)
  const handleMigrate = async () => {
    if (!targetDb) return setStatus("Please enter a target name for the migration");
    try {
      setStatus("Migrating... this may take a moment.");
      const res = await axios.post('http://localhost:5000/api/migrate', { 
        source: sourceDb, 
        target: targetDb 
      });
      setStatus(res.data.message);
      setIsVerified(false); // Reset after success
    } catch (err) {
      setStatus("Migration Failed: " + getErrorMessage(err));
    }
  };

  return (
    <div style={{ padding: '40px', maxWidth: '600px', margin: '0 auto', fontFamily: 'Arial' }}>
      <h1>PostgreSQL Manager</h1>
      <hr />
      
      {/* SECTION: CREATE */}
      <section style={{ marginBottom: '30px' }}>
        <h3>Create New Database</h3>
        <input 
          value={newDb} 
          onChange={(e) => setNewDb(e.target.value)} 
          placeholder="New DB Name" 
        />
        <button onClick={handleCreate} style={{ marginLeft: '10px' }}>Create</button>
      </section>

      {/* SECTION: EXISTING / MIGRATE */}
      <section style={{ marginBottom: '30px', padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
        <h3>Existing Database Management</h3>
        <div style={{ marginBottom: '10px' }}>
          <input 
            value={sourceDb} 
            onChange={(e) => {
              setSourceDb(e.target.value);
              setIsVerified(false); // Reset verification if they change the text
            }} 
            placeholder="Existing DB Name" 
          />
          <button onClick={handleVerify} style={{ marginLeft: '10px' }}>Verify Existence</button>
        </div>

        {/* This part is only visible if the database exists */}
        {isVerified && (
          <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#e7f3ff', borderRadius: '5px' }}>
            <p><strong>Action:</strong> Export/Migrate <code>{sourceDb}</code></p>
            <input 
              value={targetDb} 
              onChange={(e) => setTargetDb(e.target.value)} 
              placeholder="New (Target) Name" 
            />
            <button onClick={handleMigrate} style={{ marginLeft: '10px', backgroundColor: '#007bff', color: 'white' }}>
              Start Migration
            </button>
          </div>
        )}
      </section>

      {/* STATUS FEEDBACK */}
      {status && (
        <div style={{ 
          padding: '10px', 
          backgroundColor: status.includes('Error') ? '#ffebee' : '#f1f8e9',
          color: status.includes('Error') ? '#c62828' : '#2e7d32',
          border: '1px solid',
          borderRadius: '4px'
        }}>
          {status}
        </div>
      )}
    </div>
  );
}

export default App;