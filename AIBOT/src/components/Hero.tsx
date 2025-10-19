import React, { useState, useRef, useEffect } from 'react';
import Modal from 'https://esm.sh/react-modal@3.16.1';
import { Upload, FileText } from 'lucide-react';
import { saveAs } from 'file-saver';
import ReactQuill from 'https://esm.sh/react-quill@2.0.0';

Modal.setAppElement('#root');

const pageStyle = `
  .ql-editor {
    padding: 1in !important;
    width: 8.5in;
    min-height: 11in;
    box-sizing: border-box;
    box-shadow: 0 0 10px rgba(0,0,0,0.15);
    margin: 0 auto;
    background: white;
    font-family: 'Times New Roman', serif;
    font-size: 12pt;
    line-height: 1.5;
  }
  .ql-container.ql-snow { border: none; }
`;

export function Hero() {
  const [dragOver, setDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [editorHtml, setEditorHtml] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState('');
  const [docxUrl, setDocxUrl] = useState('');
  const [timeRemaining, setTimeRemaining] = useState(0);
  const fileInputRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    document.body.style.overflow = modalOpen ? 'hidden' : 'auto';
  }, [modalOpen]);

  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://cdn.jsdelivr.net/npm/react-quill@2.0.0/dist/quill.snow.css';
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);

  const handleDragOver = (e) => { e.preventDefault(); setDragOver(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setDragOver(false); };
  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };
  const handleChooseFileClick = () => fileInputRef.current?.click();
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const startProgressTimer = (estimatedSeconds) => {
    let elapsed = 0;
    setProgress(0);
    setTimeRemaining(estimatedSeconds);
    clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      elapsed += 1;
      let percent = Math.min(100, (elapsed / estimatedSeconds) * 100);
      setProgress(percent);
      setTimeRemaining(Math.max(0, estimatedSeconds - elapsed));

      // If time exceeded estimated, extend dynamically by 20 sec intervals
      if (elapsed >= estimatedSeconds && percent >= 90) {
        estimatedSeconds += 20;
      }
    }, 1000);
  };

  const stopProgressTimer = () => {
    clearInterval(timerRef.current);
    setProgress(100);
    setTimeRemaining(0);
  };

  const handleFile = async (file) => {
    if (!file) return;

    setIsProcessing(true);
    setStatusMessage('Preparing to upload...');

    try {
      const isPdf = file.type === 'application/pdf';
      setStatusMessage(`Uploading ${isPdf ? 'PDF' : 'image'}...`);

      // Step 1: Upload to Cloudinary
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', 'ml_default');

      const cloudinaryResponse = await fetch(
        'https://api.cloudinary.com/v1_1/dyl2ptmmp/upload',
        { method: 'POST', body: formData }
      );

      if (!cloudinaryResponse.ok) throw new Error('Cloudinary upload failed');
      const cloudinaryData = await cloudinaryResponse.json();
      const uploadedFileUrl = cloudinaryData.secure_url;

      // Estimate time (35 sec per page for PDF)
      let estimatedTime = 35;
      if (isPdf) {
        // rough estimate: 1 page per 1MB
        const pagesEstimate = Math.max(1, Math.ceil(file.size / (1024 * 1024)));
        estimatedTime = pagesEstimate * 35;
      }
      startProgressTimer(estimatedTime);
      setStatusMessage('Digitizing document...');

      // Step 2: Call digitize API
      const payload = isPdf
        ? { pdf_path: uploadedFileUrl }
        : { image_path: uploadedFileUrl };

      const digitizeResponse = await fetch('http://127.0.0.1:5000/digitize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!digitizeResponse.ok)
        throw new Error(`Digitization API failed: ${digitizeResponse.statusText}`);

      const digitizeData = await digitizeResponse.json();

      // Step 3: Update state
      setEditorHtml(digitizeData.pages || [digitizeData.html] || []);
      setPdfUrl(digitizeData.pdf_url);
      setDocxUrl(digitizeData.docx_url);

      stopProgressTimer();
      setStatusMessage('');
      setIsProcessing(false);
      setModalOpen(true);
    } catch (error) {
      console.error('An error occurred:', error);
      stopProgressTimer();
      setStatusMessage(`Error: ${error.message}`);
      setIsProcessing(false);
    }
  };

  const saveAsPDF = () => {
    if (pdfUrl) {
      window.open(pdfUrl, '_blank');
    } else {
      alert('PDF URL not available.');
    }
  };

  const saveAsWord = () => {
    if (docxUrl) {
      saveAs(docxUrl, 'digitized-document.docx');
    } else {
      alert('Word URL not available.');
    }
  };

  const handlePageChange = (newContent, pageIndex) => {
    const newPages = [...editorHtml];
    newPages[pageIndex] = newContent;
    setEditorHtml(newPages);
  };

  return (
    <>
      <style>{pageStyle}</style>
      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 text-white p-6 flex flex-col items-center justify-center">
        <h1 className="text-5xl font-bold mb-6 text-blue-500 text-center">
  Upload & Edit PDFs or Images with AI
</h1>

        <p className="text-lg text-gray-300 mb-12 text-center max-w-2xl">
          Drag and drop any PDF or image file. Our AI will convert it into an editable document,
          which you can then download as a PDF or Word file.
        </p>

        <div
          className={`border-2 border-dashed rounded-3xl p-12 transition-all duration-300 cursor-pointer w-full max-w-xl ${
            dragOver ? 'border-blue-400 bg-blue-100/20' : 'border-gray-400 bg-gray-100/10'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleChooseFileClick}
        >
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 mb-4 flex items-center justify-center text-blue-500">
              {dragOver ? <FileText className="w-10 h-10" /> : <Upload className="w-10 h-10" />}
            </div>
            <h3 className="text-xl font-semibold mb-2">
              {dragOver ? 'Drop Your File Here' : 'Drag & Drop or Browse File'}
            </h3>
            <p className="text-gray-400 mb-4">Supports PDF and Image files</p>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept=".pdf,image/*"
              onChange={handleFileChange}
            />
            <button className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors">
              Choose File
            </button>
          </div>
        </div>

        {isProcessing && (
          <div className="mt-6 w-full max-w-xl text-center">
            <p className="text-gray-200 font-semibold mb-2">{statusMessage}</p>
            <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
              <div
                className="bg-blue-500 h-3 transition-all duration-100 ease-linear"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <p className="text-sm text-gray-400 mt-1">
              Estimated time remaining: {timeRemaining}s
            </p>
          </div>
        )}

        <Modal
          isOpen={modalOpen}
          onRequestClose={() => setModalOpen(false)}
          style={{
            content: {
              width: '70%',
              height: '90%',
              maxWidth: '950px',
              margin: 'auto',
              padding: '0',
              borderRadius: '0.5rem',
              border: 'none',
              display: 'flex',
              flexDirection: 'column',
              zIndex: '1001',
            },
            overlay: { backgroundColor: 'rgba(0,0,0,0.8)', zIndex: '1000' },
          }}
        >
          <div className="flex justify-between items-center p-3 bg-white border-b shadow-sm flex-shrink-0">
            <div className="flex gap-2 items-center">
              <button
  onClick={saveAsPDF}
  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-lg font-semibold transition shadow-md hover:shadow-lg"
>
  📄 Save as PDF
</button>

              <button
                onClick={saveAsWord}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-lg font-semibold transition shadow-md hover:shadow-lg"
              >
                📄 Save as Word
              </button>
            </div>
            <button
              onClick={() => setModalOpen(false)}
              className="text-gray-500 hover:text-red-600 transition text-2xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200"
            >
              ✕
            </button>
          </div>

          <div id="scrollable-editor-content" className="flex-1 overflow-y-auto bg-gray-300 p-8 space-y-8">
            {editorHtml.map((pageHtml, index) => (
              <ReactQuill
                key={index}
                theme="snow"
                value={pageHtml}
                onChange={(content) => handlePageChange(content, index)}
              />
            ))}
          </div>
        </Modal>
      </div>
    </>
  );
}
