import React, { useState, useCallback, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

// Initialize PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

// --- CONFIGURATION ---
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent';

// --- RESEARCH CONSTANTS (From the successful humanization protocol) ---
const METACOGNITIVE_MARKERS = [
  "i think", "i guess", "it seems", "supposedly", "to my knowledge", "kind of", "probably", "i mean", "maybe", "honestly"
];

const DISCOURSE_MARKERS_HUMAN = [
  "actually", "honestly", "basically", "literally", "seriously", "like", "well"
];

const AI_STOP_WORDS = [
  "furthermore", "moreover", "consequently", "nevertheless", "in conclusion",
  "delve", "tapestry", "landscape", "nuanced", "comprehensive", "multifaceted",
  "utilize", "leverage", "optimize", "synergy", "paradigm", "holistic"
];

// --- PDF EXTRACTION ---
const extractTextFromPDF = async (file) => {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map(item => item.str).join(' ');
    fullText += pageText + '\n\n';
  }

  return fullText.trim();
};

// --- TASK PARSER ---
const parseTaskContent = (content) => {
  const parts = [];
  const partRegex = /Part\s+([A-Z])\s*\n?([\s\S]*?)(?=Part\s+[A-Z]|$)/gi;
  let match;

  while ((match = partRegex.exec(content)) !== null) {
    const partLetter = match[1].toUpperCase();
    let partContent = match[2].trim();

    // Check if this part has a table
    const hasTable = /\|.*\|/.test(partContent) ||
                     /Initial|Final|Displacement|Velocity|Acceleration/i.test(partContent);

    // Extract the question/prompt
    const answerIndex = partContent.indexOf('Answer:');
    const questionContent = answerIndex !== -1
      ? partContent.substring(0, answerIndex).trim()
      : partContent;

    parts.push({
      letter: partLetter,
      content: questionContent,
      hasTable,
      rawContent: partContent
    });
  }

  return parts;
};

// --- ICONS (Inline SVG Components) ---
const IconFileText = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="16" y1="13" x2="8" y2="13"/>
    <line x1="16" y1="17" x2="8" y2="17"/>
    <line x1="10" y1="9" x2="8" y2="9"/>
  </svg>
);

const IconUpload = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="17 8 12 3 7 8"/>
    <line x1="12" y1="3" x2="12" y2="15"/>
  </svg>
);

const IconTarget = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <circle cx="12" cy="12" r="6"/>
    <circle cx="12" cy="12" r="2"/>
  </svg>
);

const IconBook = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>
);

const IconClipboard = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
    <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
  </svg>
);

const IconLink = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
  </svg>
);

const IconPlus = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19"/>
    <line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);

const IconTrash = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
  </svg>
);

const IconCopy = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);

const IconRefresh = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 4 23 10 17 10"/>
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
  </svg>
);

const IconSettings = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
  </svg>
);

const IconX = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

const IconCheck = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const IconFingerprint = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12C2 6.5 6.5 2 12 2a10 10 0 0 1 8 4"/>
    <path d="M5 19.5C5.5 18 6 15 6 12c0-.7.12-1.37.34-2"/>
    <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/>
    <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/>
    <path d="M8.65 22c.21-.66.45-1.32.57-2"/>
    <path d="M14 13.12c0 2.38 0 6.38-1 8.88"/>
    <path d="M2 16h.01"/>
    <path d="M21.8 16c.2-2 .131-5.354 0-6"/>
    <path d="M9 6.8a6 6 0 0 1 9 5.2c0 .47 0 1.17-.02 2"/>
  </svg>
);

const IconBeaker = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 3h15"/>
    <path d="M6 3v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V3"/>
    <path d="M6 14h12"/>
  </svg>
);

const IconChevronDown = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);

const IconChevronUp = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="18 15 12 9 6 15"/>
  </svg>
);

// --- MAIN APP COMPONENT ---
export default function UnitActivityApp() {
  // --- API Key State ---
  const [apiKey, setApiKey] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  // --- Unit Activity Input States ---
  const [objective, setObjective] = useState('');
  const [introduction, setIntroduction] = useState('');
  const [evaluation, setEvaluation] = useState('');
  const [donorEssay, setDonorEssay] = useState('');

  // --- Tasks State (Multiple tasks with PDFs and links) ---
  const [tasks, setTasks] = useState([
    { id: 1, name: 'Task 1', pdfContent: '', pdfFileName: '', links: [''], parsedParts: [] }
  ]);

  // --- Processing & Output States ---
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [expandedTasks, setExpandedTasks] = useState({ 1: true });

  // --- File Input Refs ---
  const fileInputRefs = useRef({});

  // --- API Call Helper ---
  const callGemini = async (prompt, systemInstruction = '') => {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        ...(systemInstruction && { systemInstruction: { parts: [{ text: systemInstruction }] } }),
        generationConfig: { temperature: 0.75 }
      })
    });

    const data = await response.json();
    if (data.error) throw new Error(data.error.message);
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  };

  // --- Task Management ---
  const addTask = () => {
    const newId = Math.max(...tasks.map(t => t.id)) + 1;
    setTasks([...tasks, {
      id: newId,
      name: `Task ${newId}`,
      pdfContent: '',
      pdfFileName: '',
      links: [''],
      parsedParts: []
    }]);
    setExpandedTasks({ ...expandedTasks, [newId]: true });
  };

  const removeTask = (taskId) => {
    if (tasks.length <= 1) return;
    setTasks(tasks.filter(t => t.id !== taskId));
    const newExpanded = { ...expandedTasks };
    delete newExpanded[taskId];
    setExpandedTasks(newExpanded);
  };

  const updateTaskName = (taskId, name) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, name } : t));
  };

  const updateTaskContent = (taskId, content) => {
    const parsedParts = parseTaskContent(content);
    setTasks(tasks.map(t => t.id === taskId ? { ...t, pdfContent: content, parsedParts } : t));
  };

  // --- PDF Handling ---
  const handlePDFUpload = async (taskId, file) => {
    if (!file || file.type !== 'application/pdf') {
      setError('Please upload a valid PDF file');
      return;
    }

    try {
      setProcessingStatus(`Extracting text from ${file.name}...`);
      const text = await extractTextFromPDF(file);
      const parsedParts = parseTaskContent(text);

      setTasks(tasks.map(t =>
        t.id === taskId
          ? { ...t, pdfContent: text, pdfFileName: file.name, parsedParts }
          : t
      ));
      setProcessingStatus('');
    } catch (err) {
      setError(`Failed to extract PDF: ${err.message}`);
      setProcessingStatus('');
    }
  };

  const handleFileDrop = useCallback((taskId, e) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer?.files?.[0];
    if (file) handlePDFUpload(taskId, file);
  }, [tasks]);

  // --- Link Management ---
  const addLink = (taskId) => {
    setTasks(tasks.map(t =>
      t.id === taskId ? { ...t, links: [...t.links, ''] } : t
    ));
  };

  const updateLink = (taskId, linkIndex, value) => {
    setTasks(tasks.map(t =>
      t.id === taskId
        ? { ...t, links: t.links.map((l, i) => i === linkIndex ? value : l) }
        : t
    ));
  };

  const removeLink = (taskId, linkIndex) => {
    setTasks(tasks.map(t =>
      t.id === taskId && t.links.length > 1
        ? { ...t, links: t.links.filter((_, i) => i !== linkIndex) }
        : t
    ));
  };

  // --- Toggle Task Expansion ---
  const toggleTaskExpansion = (taskId) => {
    setExpandedTasks({ ...expandedTasks, [taskId]: !expandedTasks[taskId] });
  };

  // --- MAIN GENERATION FUNCTION ---
  const generateHumanizedResponses = async () => {
    if (!apiKey) {
      setError('Please enter your Gemini API key in settings');
      setShowSettings(true);
      return;
    }

    if (!objective && !introduction) {
      setError('Please provide at least the Objective or Introduction');
      return;
    }

    const tasksWithContent = tasks.filter(t => t.pdfContent.trim());
    if (tasksWithContent.length === 0) {
      setError('Please add at least one task with content');
      return;
    }

    if (!donorEssay.trim()) {
      setError('Please provide a donor essay for humanization structure');
      return;
    }

    setIsProcessing(true);
    setError('');
    setResults(null);

    try {
      const allResults = [];

      for (let taskIndex = 0; taskIndex < tasksWithContent.length; taskIndex++) {
        const task = tasksWithContent[taskIndex];
        setProcessingStatus(`Processing ${task.name} (${taskIndex + 1}/${tasksWithContent.length})...`);

        const taskResults = {
          taskId: task.id,
          taskName: task.name,
          parts: []
        };

        // Parse parts if not already parsed
        const parts = task.parsedParts.length > 0
          ? task.parsedParts
          : parseTaskContent(task.pdfContent);

        // If no parts detected, treat the whole content as one part
        const partsToProcess = parts.length > 0
          ? parts
          : [{ letter: 'A', content: task.pdfContent, hasTable: false }];

        for (let partIndex = 0; partIndex < partsToProcess.length; partIndex++) {
          const part = partsToProcess[partIndex];
          setProcessingStatus(`Processing ${task.name} - Part ${part.letter} (${partIndex + 1}/${partsToProcess.length})...`);

          // Build context-aware prompt for this part
          const partResponse = await generatePartResponse(
            part,
            task,
            objective,
            introduction,
            evaluation,
            donorEssay,
            task.links.filter(l => l.trim())
          );

          taskResults.parts.push({
            letter: part.letter,
            question: part.content,
            hasTable: part.hasTable,
            answer: partResponse
          });

          // Small delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        allResults.push(taskResults);
      }

      setResults(allResults);
      setProcessingStatus('');
    } catch (err) {
      setError(`Generation failed: ${err.message}`);
      setProcessingStatus('');
    } finally {
      setIsProcessing(false);
    }
  };

  // --- Generate Response for Individual Part ---
  const generatePartResponse = async (part, task, objective, introduction, evaluation, donorEssay, links) => {
    // Extract random snippets from donor essay for humanization
    const donorSentences = donorEssay.split(/[.!?]+/).filter(s => s.trim().length > 10);
    const snippetCount = Math.min(5, donorSentences.length);
    const randomSnippets = [];
    const usedIndices = new Set();

    while (randomSnippets.length < snippetCount && usedIndices.size < donorSentences.length) {
      const idx = Math.floor(Math.random() * donorSentences.length);
      if (!usedIndices.has(idx)) {
        usedIndices.add(idx);
        randomSnippets.push(donorSentences[idx].trim());
      }
    }

    const systemPrompt = `
You are a human student completing a unit activity assignment. Your goal is to produce responses that are indistinguishable from genuine human writing.

CRITICAL HUMANIZATION PROTOCOL (Follow these rules strictly):

1. STRUCTURAL CLONING FROM DONOR SNIPPETS:
   - Analyze these human-written snippets and adopt their sentence structures, rhythms, and flow:
   ${randomSnippets.map((s, i) => `   Snippet ${i + 1}: "${s}"`).join('\n')}

2. COGNITIVE LOAD SIMULATION:
   - Simulate human cognitive limitations: occasional hedging, brief uncertainty markers
   - Use natural discourse markers: ${DISCOURSE_MARKERS_HUMAN.join(', ')}
   - Include metacognitive phrases naturally: ${METACOGNITIVE_MARKERS.slice(0, 5).join(', ')}

3. BANNED AI PATTERNS (Never use these):
   - ${AI_STOP_WORDS.join(', ')}
   - Do NOT use overly perfect parallel structures
   - Do NOT summarize with "In conclusion" or similar
   - Do NOT use overly formal transitional phrases

4. BURSTINESS REQUIREMENTS:
   - Vary sentence lengths naturally (mix short and longer sentences)
   - Include some compound sentences with natural flow
   - Occasional sentence fragments are acceptable if they fit naturally

5. LEXICAL FATIGUE:
   - Reuse some common words rather than using fancy synonyms
   - Keep vocabulary accessible and natural
   - Don't artificially diversify word choice

6. RESPONSE LENGTH GUIDELINES:
   - Be BRIEF and appropriate to the question
   - Don't over-explain or pad the answer
   - If a question asks for something specific, answer that specific thing
   - For complex questions requiring more depth, you have freedom to expand naturally
   - NEVER give unnecessarily long responses

OUTPUT: Raw text only. No formatting labels or prefixes.`;

    const userPrompt = `
UNIT ACTIVITY CONTEXT:
======================
OBJECTIVE: ${objective || 'Not provided'}

INTRODUCTION: ${introduction || 'Not provided'}

EVALUATION CRITERIA: ${evaluation || 'Not provided'}

TASK: ${task.name}
TASK CONTENT: ${task.pdfContent.substring(0, 1500)}...

RELEVANT LINKS/SOURCES: ${links.length > 0 ? links.join('\n') : 'None provided'}

CURRENT QUESTION TO ANSWER:
===========================
Part ${part.letter}: ${part.content}

${part.hasTable ? 'NOTE: This question involves a table format. Provide data/answers in a clear format that can fill table cells.' : ''}

INSTRUCTIONS:
- Answer this specific question as a human student would
- Consider the evaluation criteria when crafting your response
- Be appropriately brief - don't over-answer
- Use natural human writing patterns from the donor snippets
- Your answer should directly address what the question asks

YOUR HUMAN RESPONSE:`;

    return await callGemini(userPrompt, systemPrompt);
  };

  // --- Copy Result to Clipboard ---
  const copyResult = (text) => {
    navigator.clipboard.writeText(text).catch(() => {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    });
  };

  const copyAllResults = () => {
    if (!results) return;

    let fullText = '';
    results.forEach(taskResult => {
      fullText += `=== ${taskResult.taskName} ===\n\n`;
      taskResult.parts.forEach(part => {
        fullText += `Part ${part.letter}:\n${part.answer}\n\n`;
      });
      fullText += '\n';
    });

    copyResult(fullText);
  };

  // --- RENDER ---
  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#0a0a0f',
      color: '#e4e4e7',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Header */}
      <header style={{
        borderBottom: '1px solid #27272a',
        backgroundColor: 'rgba(15, 15, 20, 0.9)',
        backdropFilter: 'blur(10px)',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}>
        <div style={{
          maxWidth: '1400px',
          margin: '0 auto',
          padding: '0 24px',
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              boxShadow: '0 0 20px rgba(99, 102, 241, 0.4)'
            }}>
              <IconBeaker />
            </div>
            <div>
              <h1 style={{
                fontWeight: 700,
                fontSize: '18px',
                color: 'white',
                margin: 0,
                letterSpacing: '-0.025em'
              }}>
                UNIT<span style={{ color: '#8b5cf6' }}>ACTIVITY</span>
              </h1>
              <p style={{
                fontSize: '10px',
                color: '#71717a',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                margin: 0
              }}>
                Humanized Response Generator
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowSettings(!showSettings)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '12px',
              fontWeight: 600,
              padding: '8px 16px',
              borderRadius: '20px',
              border: apiKey ? '1px solid #3f3f46' : '1px solid rgba(239, 68, 68, 0.5)',
              backgroundColor: apiKey ? 'transparent' : 'rgba(239, 68, 68, 0.1)',
              color: apiKey ? '#a1a1aa' : '#f87171',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            <IconSettings />
            {apiKey ? 'API KEY SET' : 'SET API KEY'}
          </button>
        </div>
      </header>

      {/* Settings Modal */}
      {showSettings && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(4px)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            backgroundColor: '#18181b',
            border: '1px solid #3f3f46',
            borderRadius: '16px',
            padding: '24px',
            width: '100%',
            maxWidth: '400px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            position: 'relative'
          }}>
            <button
              onClick={() => setShowSettings(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'none',
                border: 'none',
                color: '#71717a',
                cursor: 'pointer'
              }}
            >
              <IconX />
            </button>

            <h3 style={{
              color: 'white',
              fontWeight: 700,
              marginBottom: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <IconSettings />
              Configuration
            </h3>
            <p style={{ color: '#71717a', fontSize: '12px', marginBottom: '24px' }}>
              Enter your Google Gemini API key to power the engine.
            </p>

            <label style={{
              fontSize: '10px',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: '#a1a1aa',
              fontWeight: 600,
              marginBottom: '8px',
              display: 'block'
            }}>
              Google Gemini API Key
            </label>

            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              style={{
                width: '100%',
                backgroundColor: '#0a0a0f',
                border: '1px solid #27272a',
                borderRadius: '8px',
                padding: '12px',
                fontSize: '14px',
                color: 'white',
                fontFamily: 'monospace',
                marginBottom: '16px',
                boxSizing: 'border-box'
              }}
            />

            <button
              onClick={() => setShowSettings(false)}
              style={{
                width: '100%',
                backgroundColor: '#6366f1',
                color: 'white',
                fontWeight: 600,
                padding: '12px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <IconCheck />
              Save & Close
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '24px',
        display: 'grid',
        gridTemplateColumns: 'repeat(12, 1fr)',
        gap: '24px'
      }}>
        {/* LEFT COLUMN: Unit Activity Inputs */}
        <div style={{ gridColumn: 'span 5', display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Objective Input */}
          <div style={{
            backgroundColor: 'rgba(24, 24, 27, 0.6)',
            border: '1px solid #27272a',
            borderRadius: '12px',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '12px 16px',
              borderBottom: '1px solid #27272a',
              backgroundColor: 'rgba(24, 24, 27, 0.8)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{ color: '#6366f1' }}><IconTarget /></span>
              <span style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: '#a1a1aa'
              }}>
                Objective
              </span>
            </div>
            <textarea
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Enter the objective/goal of the unit activity..."
              style={{
                width: '100%',
                minHeight: '80px',
                backgroundColor: 'transparent',
                border: 'none',
                padding: '12px 16px',
                fontSize: '13px',
                color: '#e4e4e7',
                resize: 'vertical',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Introduction Input */}
          <div style={{
            backgroundColor: 'rgba(24, 24, 27, 0.6)',
            border: '1px solid #27272a',
            borderRadius: '12px',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '12px 16px',
              borderBottom: '1px solid #27272a',
              backgroundColor: 'rgba(24, 24, 27, 0.8)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{ color: '#8b5cf6' }}><IconBook /></span>
              <span style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: '#a1a1aa'
              }}>
                Introduction
              </span>
            </div>
            <textarea
              value={introduction}
              onChange={(e) => setIntroduction(e.target.value)}
              placeholder="Enter the introduction text that explains what you'll be doing..."
              style={{
                width: '100%',
                minHeight: '100px',
                backgroundColor: 'transparent',
                border: 'none',
                padding: '12px 16px',
                fontSize: '13px',
                color: '#e4e4e7',
                resize: 'vertical',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Evaluation Input */}
          <div style={{
            backgroundColor: 'rgba(24, 24, 27, 0.6)',
            border: '1px solid #27272a',
            borderRadius: '12px',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '12px 16px',
              borderBottom: '1px solid #27272a',
              backgroundColor: 'rgba(24, 24, 27, 0.8)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{ color: '#f59e0b' }}><IconClipboard /></span>
              <span style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: '#a1a1aa'
              }}>
                Evaluation Criteria
              </span>
            </div>
            <textarea
              value={evaluation}
              onChange={(e) => setEvaluation(e.target.value)}
              placeholder="Enter the evaluation criteria/rubric..."
              style={{
                width: '100%',
                minHeight: '120px',
                backgroundColor: 'transparent',
                border: 'none',
                padding: '12px 16px',
                fontSize: '13px',
                color: '#e4e4e7',
                resize: 'vertical',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Donor Essay Input */}
          <div style={{
            backgroundColor: 'rgba(24, 24, 27, 0.6)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: '12px',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '12px 16px',
              borderBottom: '1px solid rgba(99, 102, 241, 0.2)',
              backgroundColor: 'rgba(99, 102, 241, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: '#6366f1' }}><IconFingerprint /></span>
                <span style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  color: '#a5b4fc'
                }}>
                  Donor Essay (Humanization Source)
                </span>
              </div>
              <span style={{
                fontSize: '9px',
                backgroundColor: 'rgba(99, 102, 241, 0.2)',
                color: '#a5b4fc',
                padding: '4px 8px',
                borderRadius: '4px',
                fontWeight: 600
              }}>
                REQUIRED
              </span>
            </div>
            <textarea
              value={donorEssay}
              onChange={(e) => setDonorEssay(e.target.value)}
              placeholder="Paste a long human-written essay here. The AI will extract writing patterns, sentence structures, and stylistic elements to humanize all responses. This should be genuine human writing - it doesn't need to be related to the topic..."
              style={{
                width: '100%',
                minHeight: '180px',
                backgroundColor: 'transparent',
                border: 'none',
                padding: '12px 16px',
                fontSize: '13px',
                color: '#e4e4e7',
                resize: 'vertical',
                fontFamily: 'Georgia, serif',
                lineHeight: '1.7',
                boxSizing: 'border-box'
              }}
            />
            <div style={{
              padding: '8px 16px',
              backgroundColor: 'rgba(0, 0, 0, 0.3)',
              borderTop: '1px solid rgba(99, 102, 241, 0.1)',
              fontSize: '10px',
              color: '#71717a',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{ color: '#6366f1' }}>TIP:</span>
              The AI will pick random snippets from this essay to model sentence structures and writing patterns.
            </div>
          </div>
        </div>

        {/* MIDDLE COLUMN: Tasks */}
        <div style={{ gridColumn: 'span 4', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '8px'
          }}>
            <span style={{
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: '#a1a1aa',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <IconFileText />
              Unit Tasks
            </span>
            <button
              onClick={addTask}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: 600,
                color: '#6366f1',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <IconPlus /> Add Task
            </button>
          </div>

          {tasks.map((task, index) => (
            <div
              key={task.id}
              style={{
                backgroundColor: 'rgba(24, 24, 27, 0.6)',
                border: '1px solid #27272a',
                borderRadius: '12px',
                overflow: 'hidden'
              }}
            >
              {/* Task Header */}
              <div
                style={{
                  padding: '12px 16px',
                  borderBottom: expandedTasks[task.id] ? '1px solid #27272a' : 'none',
                  backgroundColor: 'rgba(24, 24, 27, 0.8)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer'
                }}
                onClick={() => toggleTaskExpansion(task.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '6px',
                    backgroundColor: task.pdfContent ? '#22c55e' : '#3f3f46',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: 'white'
                  }}>
                    {index + 1}
                  </span>
                  <input
                    value={task.name}
                    onChange={(e) => updateTaskName(task.id, e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'white',
                      fontWeight: 600,
                      fontSize: '13px',
                      width: '120px'
                    }}
                  />
                  {task.pdfFileName && (
                    <span style={{
                      fontSize: '10px',
                      color: '#22c55e',
                      backgroundColor: 'rgba(34, 197, 94, 0.1)',
                      padding: '2px 8px',
                      borderRadius: '4px'
                    }}>
                      {task.pdfFileName}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {tasks.length > 1 && (
                    <button
                      onClick={(e) => { e.stopPropagation(); removeTask(task.id); }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#71717a',
                        cursor: 'pointer',
                        padding: '4px'
                      }}
                    >
                      <IconTrash />
                    </button>
                  )}
                  {expandedTasks[task.id] ? <IconChevronUp /> : <IconChevronDown />}
                </div>
              </div>

              {/* Task Content */}
              {expandedTasks[task.id] && (
                <div style={{ padding: '16px' }}>
                  {/* PDF Drop Zone */}
                  <div
                    onDrop={(e) => handleFileDrop(task.id, e)}
                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                    style={{
                      border: '2px dashed #3f3f46',
                      borderRadius: '8px',
                      padding: '24px',
                      textAlign: 'center',
                      marginBottom: '12px',
                      backgroundColor: 'rgba(0, 0, 0, 0.2)',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    onClick={() => fileInputRefs.current[task.id]?.click()}
                  >
                    <input
                      type="file"
                      accept=".pdf"
                      ref={(el) => fileInputRefs.current[task.id] = el}
                      onChange={(e) => handlePDFUpload(task.id, e.target.files?.[0])}
                      style={{ display: 'none' }}
                    />
                    <div style={{ color: '#6366f1', marginBottom: '8px' }}>
                      <IconUpload />
                    </div>
                    <p style={{ fontSize: '12px', color: '#71717a', margin: 0 }}>
                      Drop PDF here or click to upload
                    </p>
                  </div>

                  {/* Or paste content */}
                  <div style={{ marginBottom: '12px' }}>
                    <label style={{
                      fontSize: '10px',
                      color: '#71717a',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      display: 'block',
                      marginBottom: '8px'
                    }}>
                      Or paste task content directly:
                    </label>
                    <textarea
                      value={task.pdfContent}
                      onChange={(e) => updateTaskContent(task.id, e.target.value)}
                      placeholder="Paste the task content here..."
                      style={{
                        width: '100%',
                        minHeight: '100px',
                        backgroundColor: 'rgba(0, 0, 0, 0.3)',
                        border: '1px solid #27272a',
                        borderRadius: '6px',
                        padding: '10px',
                        fontSize: '12px',
                        color: '#e4e4e7',
                        resize: 'vertical',
                        fontFamily: 'inherit',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {/* Parsed Parts Preview */}
                  {task.parsedParts.length > 0 && (
                    <div style={{
                      backgroundColor: 'rgba(34, 197, 94, 0.1)',
                      border: '1px solid rgba(34, 197, 94, 0.2)',
                      borderRadius: '6px',
                      padding: '10px',
                      marginBottom: '12px'
                    }}>
                      <span style={{
                        fontSize: '10px',
                        color: '#22c55e',
                        fontWeight: 600,
                        textTransform: 'uppercase'
                      }}>
                        Detected Parts: {task.parsedParts.map(p => p.letter).join(', ')}
                      </span>
                    </div>
                  )}

                  {/* Links Section */}
                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '8px'
                    }}>
                      <label style={{
                        fontSize: '10px',
                        color: '#71717a',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        <IconLink /> Reference Links
                      </label>
                      <button
                        onClick={() => addLink(task.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#6366f1',
                          cursor: 'pointer',
                          fontSize: '10px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <IconPlus /> Add
                      </button>
                    </div>

                    {task.links.map((link, linkIndex) => (
                      <div
                        key={linkIndex}
                        style={{
                          display: 'flex',
                          gap: '8px',
                          marginBottom: '8px'
                        }}
                      >
                        <input
                          value={link}
                          onChange={(e) => updateLink(task.id, linkIndex, e.target.value)}
                          placeholder="https://..."
                          style={{
                            flex: 1,
                            backgroundColor: 'rgba(0, 0, 0, 0.3)',
                            border: '1px solid #27272a',
                            borderRadius: '6px',
                            padding: '8px 10px',
                            fontSize: '11px',
                            color: '#e4e4e7',
                            fontFamily: 'monospace'
                          }}
                        />
                        {task.links.length > 1 && (
                          <button
                            onClick={() => removeLink(task.id, linkIndex)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#71717a',
                              cursor: 'pointer',
                              padding: '4px'
                            }}
                          >
                            <IconTrash />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Generate Button */}
          <button
            onClick={generateHumanizedResponses}
            disabled={isProcessing}
            style={{
              width: '100%',
              padding: '16px',
              borderRadius: '12px',
              border: 'none',
              background: isProcessing
                ? '#27272a'
                : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              color: isProcessing ? '#71717a' : 'white',
              fontWeight: 700,
              fontSize: '13px',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: isProcessing ? 'none' : '0 4px 20px rgba(99, 102, 241, 0.3)',
              marginTop: '8px'
            }}
          >
            {isProcessing ? (
              <>
                <span style={{ animation: 'spin 1s linear infinite' }}><IconRefresh /></span>
                {processingStatus || 'Processing...'}
              </>
            ) : (
              <>
                <IconBeaker />
                Generate Humanized Responses
              </>
            )}
          </button>

          {/* Error Display */}
          {error && (
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '8px',
              padding: '12px',
              fontSize: '12px',
              color: '#f87171'
            }}>
              {error}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Results */}
        <div style={{ gridColumn: 'span 3' }}>
          <div style={{
            backgroundColor: results ? 'rgba(99, 102, 241, 0.05)' : 'rgba(24, 24, 27, 0.4)',
            border: results ? '1px solid rgba(99, 102, 241, 0.2)' : '1px solid #27272a',
            borderRadius: '12px',
            minHeight: '600px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            {/* Results Header */}
            <div style={{
              padding: '12px 16px',
              borderBottom: '1px solid #27272a',
              backgroundColor: results ? 'rgba(99, 102, 241, 0.1)' : 'rgba(24, 24, 27, 0.8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <span style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: results ? '#a5b4fc' : '#71717a'
              }}>
                Generated Responses
              </span>
              {results && (
                <button
                  onClick={copyAllResults}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '10px',
                    fontWeight: 600,
                    color: '#6366f1',
                    background: 'none',
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                    borderRadius: '4px',
                    padding: '4px 8px',
                    cursor: 'pointer'
                  }}
                >
                  <IconCopy /> Copy All
                </button>
              )}
            </div>

            {/* Results Content */}
            <div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
              {results ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {results.map((taskResult) => (
                    <div key={taskResult.taskId}>
                      <h3 style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: '#a5b4fc',
                        marginBottom: '12px',
                        paddingBottom: '8px',
                        borderBottom: '1px solid rgba(99, 102, 241, 0.2)'
                      }}>
                        {taskResult.taskName}
                      </h3>

                      {taskResult.parts.map((part) => (
                        <div
                          key={part.letter}
                          style={{
                            marginBottom: '16px',
                            backgroundColor: 'rgba(0, 0, 0, 0.3)',
                            borderRadius: '8px',
                            overflow: 'hidden'
                          }}
                        >
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 12px',
                            backgroundColor: 'rgba(99, 102, 241, 0.1)',
                            borderBottom: '1px solid rgba(99, 102, 241, 0.1)'
                          }}>
                            <span style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              color: '#8b5cf6'
                            }}>
                              Part {part.letter}
                            </span>
                            <button
                              onClick={() => copyResult(part.answer)}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#71717a',
                                cursor: 'pointer',
                                padding: '2px'
                              }}
                            >
                              <IconCopy />
                            </button>
                          </div>
                          <div style={{
                            padding: '12px',
                            fontSize: '13px',
                            color: '#e4e4e7',
                            lineHeight: '1.7',
                            fontFamily: 'Georgia, serif',
                            whiteSpace: 'pre-wrap'
                          }}>
                            {part.answer}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#52525b',
                  textAlign: 'center',
                  padding: '40px'
                }}>
                  {isProcessing ? (
                    <>
                      <div style={{
                        width: '60px',
                        height: '60px',
                        border: '3px solid #27272a',
                        borderTop: '3px solid #6366f1',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite',
                        marginBottom: '16px'
                      }} />
                      <p style={{ fontSize: '12px', color: '#6366f1', fontWeight: 600 }}>
                        {processingStatus || 'Processing...'}
                      </p>
                    </>
                  ) : (
                    <>
                      <div style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '16px',
                        backgroundColor: '#18181b',
                        border: '1px solid #27272a',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '16px',
                        color: '#3f3f46'
                      }}>
                        <IconFileText />
                      </div>
                      <p style={{ fontSize: '13px', color: '#52525b', marginBottom: '8px' }}>
                        No responses generated yet
                      </p>
                      <p style={{ fontSize: '11px', color: '#3f3f46', maxWidth: '200px' }}>
                        Fill in the unit activity details and click generate to create humanized responses
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '24px',
        borderTop: '1px solid #18181b',
        textAlign: 'center'
      }}>
        <p style={{ color: '#52525b', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          Unit Activity Humanizer • Structural DNA + Cognitive Simulation
        </p>
      </footer>

      {/* Global Styles */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        * {
          box-sizing: border-box;
        }

        textarea:focus, input:focus {
          outline: none;
          border-color: rgba(99, 102, 241, 0.5) !important;
        }

        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }

        ::-webkit-scrollbar-track {
          background: #18181b;
        }

        ::-webkit-scrollbar-thumb {
          background: #3f3f46;
          border-radius: 4px;
        }

        ::-webkit-scrollbar-thumb:hover {
          background: #52525b;
        }

        @media (max-width: 1024px) {
          main {
            grid-template-columns: 1fr !important;
          }

          main > div {
            grid-column: span 1 !important;
          }
        }
      `}</style>
    </div>
  );
}
