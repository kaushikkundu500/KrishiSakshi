
import './App.css'
import { useState, useRef } from 'react'

import bengaliFont from "./NotoSansBengali-VariableFont_wdth,wght.ttf?url";

import {
  ArrowUpRight,
  Leaf,
  Menu,
  Mic,
  BrainCircuit,
  Satellite,
  MapPin,
  Wheat,
  ImagePlus,
  Send
} from 'lucide-react'

function App() {
  const [submitted, setSubmitted] = useState(false)
  const [images, setImages] = useState([])
  const [description, setDescription] = useState('')
  const [claimDetails, setClaimDetails] = useState(null)
  const [farmer, setFarmer] = useState({
  name: '',
  mobile: '',
  district: '',
  village: '',
  crop: '',
  damageType: ''
})
  const [verificationStatus, setVerificationStatus] = useState('')
  const [language, setLanguage] = useState('bn-IN')
  const [isListening, setIsListening] = useState(false)

  const imageInputRef = useRef(null)
  const recognitionRef = useRef(null)

  // Report completeness score
  const evidenceScore =
    (description.trim().length >= 30
      ? 50
      : description.trim().length >= 10
        ? 25
        : 0) +
    (images.length > 0 ? 50 : 0)

  // Image upload
 
// Image upload with metadata

  // Image upload with GPS metadata
  const handleImageChange = async (event) => {
    const files = Array.from(event.target.files)

    const validFiles = files.filter(file =>
      file.type.startsWith('image/')
    )

    if (validFiles.length !== files.length) {
      alert('Only image files are allowed.')
    }

    if (validFiles.length > 5) {
      alert('You can upload a maximum of 5 photos.')
      event.target.value = ''
      return
    }

    const getGPSLocation = () => {
      return new Promise((resolve) => {
        if (!navigator.geolocation) {
          resolve(null)
          return
        }

        navigator.geolocation.getCurrentPosition(
          (position) => {
            resolve({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy
            })
          },
          () => resolve(null),
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
          }
        )
      })
    }

    const gps = await getGPSLocation()
    const uploadedAt = new Date().toISOString()

    const newImages = validFiles.map(file => ({
      file,
      name: file.name,
      uploadedAt,
      gps,
      gpsStatus: gps
        ? 'Location captured at upload'
        : 'GPS not available'
    }))

    setImages(newImages)
  }


  // Remove image
  const removeImage = (index) => {
    const updatedImages = images.filter((_, i) => i !== index)

    setImages(updatedImages)

    if (updatedImages.length === 0 && imageInputRef.current) {
      imageInputRef.current.value = ''
    }
  }

  // Voice input
  const startVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser.')
      return
    }

    const recognition = new SpeechRecognition()

    recognition.lang = language
    recognition.continuous = true
    recognition.interimResults = true

    recognition.onresult = (event) => {
      let transcript = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript + ' '
        }
      }

      if (transcript) {
        setDescription(prev => prev + transcript)
      }
    }

    recognition.onend = () => {
      setIsListening(false)
      recognitionRef.current = null
    }

    recognition.onerror = (event) => {
      console.log('Speech recognition error:', event.error)
      setIsListening(false)
      recognitionRef.current = null
    }

    recognitionRef.current = recognition
    recognition.start()
    setIsListening(true)
  }

  const stopVoiceInput = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
  }

  // Extract claim details using rule-based JavaScript
  const extractClaimDetails = (text) => {
    const lowerText = text.toLowerCase()

    let crop = 'Not identified'
    let area = 'Not identified'
    let cause = 'Not identified'

    // Crop detection
    if (
      lowerText.includes('ধান') ||
      lowerText.includes('rice') ||
      lowerText.includes('धान') ||
      lowerText.includes('चावल')
    ) {
      crop = 'Rice'
    } else if (
      lowerText.includes('গম') ||
      lowerText.includes('wheat') ||
      lowerText.includes('गेहूं')
    ) {
      crop = 'Wheat'
    } else if (
      lowerText.includes('আলু') ||
      lowerText.includes('potato') ||
      lowerText.includes('आलू')
    ) {
      crop = 'Potato'
    } else if (
      lowerText.includes('সবজি') ||
      lowerText.includes('vegetable') ||
      lowerText.includes('सब्जी')
    ) {
      crop = 'Vegetables'
    }

    // Area detection
    const areaMatch = lowerText.match(
      /([0-9০-৯०-९]+)\s*(bigha|বিঘা|बीघा|बीघे)/i
    )

    if (areaMatch) {
      const allDigits = '০১২৩৪৫৬৭৮৯०१२३४५६७८९'

      const englishNumber = areaMatch[1].replace(
        /[০-৯०-९]/g,
        digit => allDigits.indexOf(digit) % 10
      )

      area = englishNumber + ' Bigha'
    }

    // Damage cause detection
    if (
      lowerText.includes('বন্যা') ||
      lowerText.includes('flood') ||
      lowerText.includes('बाढ़')
    ) {
      cause = 'Flood'
    } else if (
      lowerText.includes('heavy rainfall') ||
      lowerText.includes('অতিবৃষ্টি') ||
      lowerText.includes('भारी बारिश')
    ) {
      cause = 'Heavy Rainfall'
    } else if (
      lowerText.includes('drought') ||
      lowerText.includes('খরা') ||
      lowerText.includes('सूखा')
    ) {
      cause = 'Drought'
    } else if (
      lowerText.includes('storm') ||
      lowerText.includes('ঝড়') ||
      lowerText.includes('तूफान')
    ) {
      cause = 'Storm'
    }

    return { crop, area, cause }
  }

  // Submit damage report
  const handleSubmit = (event) => {
    event.preventDefault()
    if (
  !farmer.name.trim() ||
  !/^[0-9]{10}$/.test(farmer.mobile) ||
  !farmer.district.trim() ||
  !farmer.village.trim() ||
  !farmer.crop ||
  !farmer.damageType
) {
  alert('Please complete all farmer information correctly.')
  return
}

    const extractedDetails = extractClaimDetails(description)
    if (
  extractedDetails.crop !== 'Not identified' &&
  farmer.crop !== 'Other' &&
  !farmer.crop.toLowerCase().includes(extractedDetails.crop.toLowerCase())
) {
  alert('Selected crop does not match your description.')
  return
}

if (
  extractedDetails.cause !== 'Not identified' &&
  farmer.damageType !== 'Other' &&
  farmer.damageType.toLowerCase() !== extractedDetails.cause.toLowerCase()
) {
  alert('Selected damage type does not match your description.')
  return
}

   setClaimDetails({
  ...extractedDetails,
  farmer: { ...farmer }
})

    if (
      extractedDetails.crop !== 'Not identified' &&
      extractedDetails.area !== 'Not identified' &&
      extractedDetails.cause !== 'Not identified'
    ) {
      setVerificationStatus('Ready for review')
    } else {
      setVerificationStatus('More information needed')
    }

    setSubmitted(true)
  }

const convertImageToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Image conversion failed'))

    reader.readAsDataURL(file)
  })
}



const generatePDF = async () => {
 const convertedImages = await Promise.all(
  images.map(async (image) => ({
    name: image.name,
    data: await convertImageToBase64(image.file),
    uploadedAt: image.uploadedAt,
    gps: image.gps,
    gpsStatus: image.gpsStatus
  }))
)

  const printWindow = window.open('', '_blank')

  if (!printWindow) {
    alert('Please allow pop-ups to print the report.')
    return
  }

  const safe = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char])

  const farmer = claimDetails.farmer

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="bn">
    <head>
      <meta charset="UTF-8">
      <title>KrishiSakshi Report</title>
      <style>
        @font-face {
          font-family: BengaliFont;
          src: url('${bengaliFont}') format('truetype');
        }
        body {
          font-family: BengaliFont, 'Nirmala UI', sans-serif;
          padding: 30px;
          line-height: 1.9;
          color: #183b2b;
        }
        h1, h2 { color: #176b43; }
        .details {
          background: #f4f8f4;
          padding: 15px;
          margin-bottom: 20px;
        }
          .photo-evidence {
  margin: 18px 0;
  padding: 12px;
  background: #f4f8f4;
  border: 1px solid #dce9df;
  border-radius: 10px;
  page-break-inside: avoid;
}

.photo-evidence img {
  display: block;
  max-width: 100%;
  max-height: 320px;
  object-fit: contain;
  margin: 10px auto;
  border-radius: 8px;
}

.photo-evidence p {
  text-align: center;
  font-size: 12px;
  color: #52665a;
}
        .description {
          white-space: pre-wrap;
          line-height: 2;
          color: #222;
        }
        @page { size: A4; margin: 15mm; }
      </style>
    </head>
    <body>
     <h1>🌾 KrishiSakshi</h1>
<p><strong>Farmer Crop Damage Evidence Report</strong></p>
<p>Voice-first reporting • Evidence organisation • Farmer-first</p>
      <p>Crop Damage Evidence Report</p>
      <p>Date: ${new Date().toLocaleDateString()}</p>

      <h2>Farmer Information</h2>
      <div class="details">
        <p>Name: ${safe(farmer.name)}</p>
        <p>Mobile: ${safe(farmer.mobile)}</p>
        <p>District: ${safe(farmer.district)}</p>
        <p>Village: ${safe(farmer.village)}</p>
      </div>

      <h2>Crop Damage Details</h2>
      <div class="details">
        <p>Selected Crop: ${safe(farmer.crop)}</p>
        <p>Selected Damage: ${safe(farmer.damageType)}</p>
        <p>Detected Crop: ${safe(claimDetails.crop)}</p>
        <p>Detected Area: ${safe(claimDetails.area)}</p>
        <p>Detected Cause: ${safe(claimDetails.cause)}</p>
      </div>

      <h2>Farmer Description</h2>
      <div class="description">${safe(description)}</div>

<h2>Uploaded Photo Evidence</h2>

${
  convertedImages.length > 0
    ? convertedImages.map((image, index) => `
      <div class="photo-evidence">
        <img src="${image.data}" alt="Crop damage evidence ${index + 1}">
        <p>Photo ${index + 1}: ${safe(image.name)}</p>
      </div>
    `).join('')
    : '<p>No crop damage photographs uploaded.</p>'
}

      <h2>Report Assessment</h2>
      <p>Status: ${safe(verificationStatus)}</p>
      <p>Completeness: ${safe(evidenceScore)}/100</p>

      <hr>
      <p>Demo report — Not an official insurance claim.</p>
    </body>
    </html>
  `)

  printWindow.document.close()

  printWindow.onload = async () => {
    await printWindow.document.fonts.ready
    printWindow.focus()
    printWindow.print()
  }
}


  return (
    <div className="website">

      {/* NAVBAR */}
      <nav className="navbar">
        <a href="/" className="logo">
          <div className="logo-icon">
            <Leaf size={22} />
          </div>

          <span>
            Krishi<span className="logo-highlight">Sakshi.</span>
          </span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#how-it-works">How it works</a>
          <a href="#technology">Technology</a>
          <a href="#about">About us</a>
        </div>

        <a href="#claim" className="nav-button">
          Get started <ArrowUpRight size={17} />
        </a>

        <button className="mobile-menu" aria-label="Open menu">
          <Menu size={24} />
        </button>
      </nav>

      {/* HERO SECTION */}
      <main id="home" className="hero">

        <div className="hero-content">

          <div className="eyebrow">
            <span className="status-dot"></span>
            SMART AGRICULTURE INTELLIGENCE
          </div>

          <h1>
            Your harvest.
            <br />
            Your voice.
            <br />
            <span>Your evidence.</span>
          </h1>

          <p className="hero-description">
            Crop damage shouldn't mean losing your rights.
            Speak in your language, document your loss,
            and let intelligent technology support your claim.
          </p>

          <div className="hero-actions">
            <a href="#claim" className="primary-button">
              Start your claim <ArrowUpRight size={19} />
            </a>

            <a href="#how-it-works" className="secondary-button">
              Discover how it works
            </a>
          </div>

          <div className="hero-trust">
            <span>Voice-first reporting</span>
            <span>Evidence organisation</span>
            <span>Farmer-first</span>
          </div>

        </div>

        <div className="hero-visual">

          <div className="visual-image">
            <div className="image-overlay">
              <span>FIELD INTELLIGENCE</span>
              <h3>Every field has a story.</h3>
              <p>Technology helps bring that story forward.</p>
            </div>
          </div>

          <div className="floating-card">
            <div className="floating-icon">
              <Leaf size={20} />
            </div>

            <div>
              <strong>Evidence matters.</strong>
              <p>Every detail tells a story.</p>
            </div>
          </div>

        </div>

      </main>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="how-section">

        <div className="section-heading">

          <span className="section-label">HOW IT WORKS</span>

          <h2>
            From a farmer's voice
            <br />
            to <span>a clearer claim report.</span>
          </h2>

          <p>
            A simple process designed around the needs of farmers,
            with a focus on accessible reporting and organised information.
          </p>

        </div>

        <div className="steps-container">

          <div className="step-card">

            <div className="step-top">
              <span>01 / REPORT</span>
              <Mic size={27} />
            </div>

            <h3>Tell your story.</h3>

            <p>
              Report crop damage using your voice,
              photos or simple text in your preferred language.
            </p>

            <span className="step-number">01</span>

          </div>

          <div className="step-card featured-step">

            <div className="step-top">
              <span>02 / ANALYSE</span>
              <BrainCircuit size={27} />
            </div>

            <h3>Extract key details.</h3>

            <p>
              The app identifies crop, affected area and
              reported cause from the farmer's description.
            </p>

            <span className="step-number">02</span>

          </div>

          <div className="step-card">

            <div className="step-top">
              <span>03 / VERIFY</span>
              <Satellite size={27} />
            </div>

            <h3>Bring evidence together.</h3>

            <p>
              Future integration of weather and satellite data
              can provide independent context for reported crop damage.
            </p>

            <span className="step-number">03</span>

          </div>

        </div>

      </section>

      {/* IMPACT SECTION */}
      <section id="technology" className="impact-section">

        <div className="impact-header">

          <div>
            <span className="section-label">
              THE INTELLIGENCE BEHIND IT
            </span>

            <h2>
              More than a claim.
              <br />
              <span>A layer of evidence.</span>
            </h2>
          </div>

          <p>
            Designed to bring farmer reports and independent
            environmental information together in one platform.
          </p>

        </div>

        <div className="impact-grid">

          <div className="impact-main">

            <span className="impact-tag">
              01 — FUTURE SATELLITE INTEGRATION
            </span>

            <h3>See the bigger picture.</h3>

            <p>
              Planned satellite data integration could help assess
              flood-affected areas and environmental changes
              around reported farmland.
            </p>

            <div className="satellite-visual">

              <div className="satellite-circle">
                <Satellite size={45} />
              </div>

              <span>EARTH OBSERVATION</span>

            </div>

          </div>

          <div className="impact-side">

            <div className="intelligence-card">

              <span>02 — FUTURE WEATHER INTEGRATION</span>

              <h3>Understand the rainfall.</h3>

              <p>
                Future weather data integration can help establish
                rainfall and extreme-weather context for reported
                crop damage.
              </p>

            </div>

            <div className="intelligence-card">

              <span>03 — REPORT ANALYSIS</span>

              <h3>Turn stories into structured data.</h3>

              <p>
                Rule-based text processing identifies crop type,
                affected land area and reported damage cause.
              </p>

            </div>

          </div>

        </div>

      </section>

      {/* FARMER CLAIM SECTION */}
      <section id="claim" className="claim-section">

        <div className="claim-heading">

          <span className="section-label">
            FARMER SUPPORT PORTAL
          </span>

          <h2>
            Your loss deserves
            <br />
            <span>to be heard.</span>
          </h2>

          <p>
            Share your crop damage details.
            Let technology help organise your evidence.
          </p>

        </div>

        <div className="claim-container">

          <div className="claim-intro">

            <div className="claim-icon">
              <Wheat size={30} />
            </div>

            <span>NEW DAMAGE REPORT</span>

            <h3>Let's document your loss.</h3>

            <p>
              Provide a few details about your farmland
              and the damage you experienced.
            </p>

            <div className="claim-note">
              <MapPin size={19} />
              <span>
                Your location helps us understand the reported event.
              </span>
            </div>

          </div>

          <form className="claim-form" onSubmit={handleSubmit}>

            <div className="form-title">
              <h3>Farmer information</h3>
              <span>STEP 01 / 03</span>
            </div>

            <div className="form-row">

              <div className="form-group">
                <label>Farmer's full name</label>
                <input
  type="text"
  placeholder="Enter your full name"
  value={farmer.name}
  onChange={(event) =>
    setFarmer({ ...farmer, name: event.target.value })
  }
  required
/>
              </div>

              <div className="form-group">
                <label>Mobile number</label>
                <input
  type="tel"
  placeholder="Enter mobile number"
  value={farmer.mobile}
  onChange={(event) =>
    setFarmer({ ...farmer, mobile: event.target.value })
  }
  pattern="[0-9]{10}"
  maxLength={10}
  required
/>
              </div>

            </div>

            <div className="form-row">

              <div className="form-group">
                <label>District</label>
                <input
  type="text"
  placeholder="Enter your district"
  value={farmer.district}
  onChange={(event) =>
    setFarmer({ ...farmer, district: event.target.value })
  }
  required
/>
              </div>

              <div className="form-group">
                <label>Village</label>
                <input
  type="text"
  placeholder="Enter your village"
  value={farmer.village}
  onChange={(event) =>
    setFarmer({ ...farmer, village: event.target.value })
  }
  required
/>
              </div>

            </div>

            <div className="form-row">

              <div className="form-group">
                <label>Crop type</label>

                <select
  value={farmer.crop}
  onChange={(event) =>
    setFarmer({ ...farmer, crop: event.target.value })
  }
  required
>
  <option value="" disabled>Select crop</option>
  <option>Rice / Paddy</option>
  <option>Wheat</option>
  <option>Potato</option>
  <option>Vegetables</option>
  <option>Other</option>
</select>
              </div>

              <div className="form-group">
                <label>Damage type</label>

                <select
  value={farmer.damageType}
  onChange={(event) =>
    setFarmer({ ...farmer, damageType: event.target.value })
  }
  required
>
  <option value="" disabled>Select damage</option>
  <option>Flood</option>
  <option>Heavy rainfall</option>
  <option>Drought</option>
  <option>Storm</option>
  <option>Other</option>
</select>
              </div>

            </div>

            <div className="form-group">

              <label>Select your language</label>

              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                <option value="bn-IN">বাংলা (Bengali)</option>
                <option value="hi-IN">हिन्दी (Hindi)</option>
                <option value="en-IN">English</option>
              </select>

              <label>Describe the crop damage</label>

              <textarea
                placeholder="Tell us what happened to your crops..."
                rows="4"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                required
              />

              <button
                type="button"
                className="voice-button"
                onClick={isListening ? stopVoiceInput : startVoiceInput}
              >
                <Mic size={18} />
                {isListening ? 'Stop listening' : 'Describe using voice'}
              </button>

            </div>

            <div className="form-group">

              <label>Upload crop damage photographs</label>

              <label className="upload-box">

                <ImagePlus size={28} />

                <strong>Click to upload photographs</strong>

                <span>PNG, JPG or JPEG</span>

                <input
                  type="file"
                  accept="image/*"
                  multiple
                  ref={imageInputRef}
                  onChange={handleImageChange}
                />

              </label>

              {images.length > 0 && (

                <div className="image-preview">

                  {images.map((image, index) => (

                    <div className="preview-item" key={index}>

                      <img
                        src={URL.createObjectURL(image.file)}
                        alt={`Crop damage ${index + 1}`}
                      />

                      <p className="image-name">{image.name}</p>

                      <p className="image-size">
                       {(image.file.size / 1024).toFixed(1)} KB
                      </p>

                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                      >
                        Remove
                      </button>

                    </div>

                  ))}

                </div>

              )}

            </div>

            <button type="submit" className="claim-submit">
              Submit damage report
              <Send size={18} />
            </button>

            {submitted && (

              <div className="success-message">
                <strong>Report submitted successfully!</strong>
                <p>Your demo damage report has been recorded.</p>
              </div>

            )}

            {claimDetails && (

              <div className="claim-analysis-card">

                <div className="analysis-header">

                  <BrainCircuit size={24} />

                  <div>
                    <h3>Claim Analysis</h3>
                    <p>Extracted from your damage report</p>
                  </div>

                </div>

                <div className="analysis-details">

                  <div>
                    <span>Crop Type</span>
                    <strong>{claimDetails.crop}</strong>
                  </div>

                  <div>
                    <span>Land Area</span>
                    <strong>{claimDetails.area}</strong>
                  </div>

                  <div>
                    <span>Damage Cause</span>
                    <strong>{claimDetails.cause}</strong>
                  </div>

                </div>
                <div className="analysis-details farmer-details">
  <div>
    <span>Farmer Name</span>
    <strong>{claimDetails.farmer.name}</strong>
  </div>

  <div>
    <span>Mobile Number</span>
    <strong>{claimDetails.farmer.mobile}</strong>
  </div>

  <div>
    <span>District</span>
    <strong>{claimDetails.farmer.district}</strong>
  </div>

  <div>
    <span>Village</span>
    <strong>{claimDetails.farmer.village}</strong>
  </div>

  <div>
    <span>Selected Crop</span>
    <strong>{claimDetails.farmer.crop}</strong>
  </div>

  <div>
    <span>Selected Damage</span>
    <strong>{claimDetails.farmer.damageType}</strong>
  </div>
</div>

                <p className="analysis-note">
                  Please review these details before proceeding.
                </p>

                <div className="verification-status">
                  <span>Report Status</span>
                  <strong>{verificationStatus}</strong>
                </div>

                <div className="evidence-score">

                  <div>
                    <span>Report Completeness Score</span>
                    <strong>{evidenceScore}/100</strong>
                  </div>

                  <div className="score-track">
                    <div
                      className="score-fill"
                      style={{ width: `${evidenceScore}%` }}
                    ></div>
                  </div>

                </div>

                <p className="score-explanation">
                  {description.trim().length >= 30 && images.length > 0
                    ? 'Great! Your report includes a detailed description and supporting photo.'
                    : description.trim().length < 30 && images.length > 0
                      ? 'Add more details about the crop damage to improve your report.'
                      : description.trim().length >= 30
                        ? 'Good start! Upload a crop damage photo to complete your report.'
                        : 'Please provide more details and upload a crop damage photo.'}
                </p>
                <button
  type="button"
  className="claim-submit"
  onClick={generatePDF}
>
 Print / Save PDF Report
  <ArrowUpRight size={18} />
</button>

              </div>

            )}

            <p className="form-disclaimer">
              Demo interface — no real insurance claim will be submitted.
            </p>

          </form>

        </div>

      </section>

    </div>
  )
}

export default App
