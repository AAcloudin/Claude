import React, { useState } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import UnitActivityApp from './UnitActivityApp'

// App Selector Component
function AppSelector() {
  const [selectedApp, setSelectedApp] = useState(null)

  // If an app is selected, render it
  if (selectedApp === 'discussion') {
    return (
      <div>
        <button
          onClick={() => setSelectedApp(null)}
          style={{
            position: 'fixed',
            top: '16px',
            left: '16px',
            zIndex: 1000,
            padding: '8px 16px',
            backgroundColor: '#27272a',
            color: '#a1a1aa',
            border: '1px solid #3f3f46',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          ← Back to Selection
        </button>
        <App />
      </div>
    )
  }

  if (selectedApp === 'unit-activity') {
    return (
      <div>
        <button
          onClick={() => setSelectedApp(null)}
          style={{
            position: 'fixed',
            top: '16px',
            left: '16px',
            zIndex: 1000,
            padding: '8px 16px',
            backgroundColor: '#27272a',
            color: '#a1a1aa',
            border: '1px solid #3f3f46',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          ← Back to Selection
        </button>
        <UnitActivityApp />
      </div>
    )
  }

  // Selection Screen
  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#0a0a0f',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      padding: '24px'
    }}>
      <div style={{ textAlign: 'center', marginBottom: '48px' }}>
        <h1 style={{
          fontSize: '32px',
          fontWeight: 800,
          color: 'white',
          marginBottom: '12px',
          letterSpacing: '-0.025em'
        }}>
          AI <span style={{ color: '#8b5cf6' }}>Humanization</span> Suite
        </h1>
        <p style={{
          color: '#71717a',
          fontSize: '14px',
          maxWidth: '500px'
        }}>
          Choose your humanization tool based on your task type
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '24px',
        maxWidth: '800px'
      }}>
        {/* Discussion Humanizer Card */}
        <div
          onClick={() => setSelectedApp('discussion')}
          style={{
            backgroundColor: '#18181b',
            border: '1px solid #27272a',
            borderRadius: '16px',
            padding: '32px',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            position: 'relative',
            overflow: 'hidden'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#3b82f6'
            e.currentTarget.style.transform = 'translateY(-4px)'
            e.currentTarget.style.boxShadow = '0 20px 40px rgba(59, 130, 246, 0.15)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = '#27272a'
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = 'none'
          }}
        >
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: 'linear-gradient(90deg, #3b82f6, #6366f1)'
          }} />

          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '20px',
            boxShadow: '0 8px 20px rgba(59, 130, 246, 0.3)'
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          </div>

          <h2 style={{
            color: 'white',
            fontSize: '20px',
            fontWeight: 700,
            marginBottom: '8px'
          }}>
            Discussion Humanizer
          </h2>

          <p style={{
            color: '#71717a',
            fontSize: '13px',
            lineHeight: '1.6',
            marginBottom: '20px'
          }}>
            For discussion posts and forum responses. Uses 3 peer examples + donor skeleton to generate humanized discussion responses.
          </p>

          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px'
          }}>
            <span style={{
              backgroundColor: 'rgba(59, 130, 246, 0.1)',
              color: '#60a5fa',
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '10px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              3 Peer Examples
            </span>
            <span style={{
              backgroundColor: 'rgba(99, 102, 241, 0.1)',
              color: '#a5b4fc',
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '10px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              Donor Skeleton
            </span>
          </div>
        </div>

        {/* Unit Activity Card */}
        <div
          onClick={() => setSelectedApp('unit-activity')}
          style={{
            backgroundColor: '#18181b',
            border: '1px solid #27272a',
            borderRadius: '16px',
            padding: '32px',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            position: 'relative',
            overflow: 'hidden'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#8b5cf6'
            e.currentTarget.style.transform = 'translateY(-4px)'
            e.currentTarget.style.boxShadow = '0 20px 40px rgba(139, 92, 246, 0.15)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = '#27272a'
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = 'none'
          }}
        >
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: 'linear-gradient(90deg, #8b5cf6, #a855f7)'
          }} />

          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #8b5cf6, #a855f7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '20px',
            boxShadow: '0 8px 20px rgba(139, 92, 246, 0.3)'
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4.5 3h15"/>
              <path d="M6 3v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V3"/>
              <path d="M6 14h12"/>
            </svg>
          </div>

          <h2 style={{
            color: 'white',
            fontSize: '20px',
            fontWeight: 700,
            marginBottom: '8px'
          }}>
            Unit Activity Humanizer
          </h2>

          <p style={{
            color: '#71717a',
            fontSize: '13px',
            lineHeight: '1.6',
            marginBottom: '20px'
          }}>
            For multi-part unit activities with tasks. Supports PDF upload, multiple tasks, reference links, and per-part humanized responses.
          </p>

          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px'
          }}>
            <span style={{
              backgroundColor: 'rgba(139, 92, 246, 0.1)',
              color: '#c4b5fd',
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '10px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              PDF Upload
            </span>
            <span style={{
              backgroundColor: 'rgba(168, 85, 247, 0.1)',
              color: '#d8b4fe',
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '10px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              Multi-Task
            </span>
            <span style={{
              backgroundColor: 'rgba(192, 132, 252, 0.1)',
              color: '#e9d5ff',
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '10px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              Reference Links
            </span>
          </div>
        </div>
      </div>

      <p style={{
        marginTop: '48px',
        color: '#3f3f46',
        fontSize: '11px',
        textTransform: 'uppercase',
        letterSpacing: '0.1em'
      }}>
        Humanization Suite v2.0 • Cognitive Load Simulation
      </p>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppSelector />
  </React.StrictMode>
)
