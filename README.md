# purpose

A comprehensive MERN-based legal assistant application that demystifies complex legal documents and provides intelligent legal guidance through multiple interaction modes.

## Features

### 🎯 Multi-Mode Interface
- **Voice Agent**: Interactive voice-based legal consultation
- **Chat Mode**: Text-based conversation with AI assistant  
- **Legal Chat**: Specialized legal document analysis and Q&A

### 📄 Document Processing
- PDF document upload and analysis
- Word document (.docx) support via Mammoth.js
- Intelligent document summarization
- Risk assessment and legal insights

### 🤖 AI-Powered Assistance
- Google Generative AI integration
- Context-aware legal responses
- Document-specific Q&A capabilities
- Risk analysis and recommendations

### 📚 Legal Resources
- Curated legal resources and references
- Risk assessment panels
- Legal guidance and recommendations

## Tech Stack

### Frontend
- **React 19** - Modern UI framework
- **Vite** - Fast build tool and dev server
- **CSS3** - Custom styling
- **React Markdown** - Markdown rendering with syntax highlighting
- **PDF.js** - PDF document processing
- **Mammoth.js** - Word document processing

### Backend  
- **Node.js** - Runtime environment
- **Express.js** - Web application framework
- **MongoDB** with **Mongoose** - Database and ODM
- **Google Generative AI** - AI/ML capabilities
- **CORS** - Cross-origin resource sharing

### Development Tools
- **ESLint** - Code linting
- **Nodemon** - Auto-restart during development
- **Concurrently** - Run multiple scripts simultaneously

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- MongoDB
- Google Generative AI API key

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd SigmaGPT
```

2. Install all dependencies:
```bash
npm run install:all
```

3. Set up environment variables:
Create a `.env` file in the Backend directory with:
```env
GOOGLE_API_KEY=your_google_api_key_here
MONGODB_URI=your_mongodb_connection_string
PORT=5000
```

4. Start the development servers:
```bash
npm run dev
```

This will start both the frontend (http://localhost:3000) and backend (http://localhost:5000) concurrently.

### Available Scripts

#### Root Level
- `npm run dev` - Start both frontend and backend in development mode
- `npm run install:all` - Install dependencies for all projects
- `npm run build` - Build the frontend for production

#### Frontend
- `npm run dev` - Start Vite development server
- `npm run build` - Build for production
- `npm run lint` - Run ESLint
- `npm run preview` - Preview production build

#### Backend
- `npm run start` - Start production server
- `npm run dev` - Start development server with nodemon

## Project Structure

```
Aurora/
├── Frontend/                 # React frontend application
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── services/        # API services
│   │   ├── hooks/           # Custom React hooks
│   │   └── assets/          # Static assets
├── Backend/                 # Node.js backend application
│   ├── models/              # MongoDB models
│   ├── routes/              # Express routes
│   ├── utils/               # Utility functions
│   └── server.js            # Main server file
├── package.json             # Root package configuration
└── README.md               # Project documentation
```

## Key Features Detail

### Voice Agent Mode
Interactive voice-based interface for legal consultations with real-time processing and intelligent responses.

### Document Analysis
Upload legal documents (PDF/DOCX) for:
- Automated summarization
- Risk assessment
- Key points extraction
- Interactive Q&A based on document content

### Legal Chat Mode
Specialized interface for legal professionals with:
- Advanced legal reasoning
- Document-context aware responses
- Legal resource integration
- Professional legal guidance

## API Integration

The application integrates with Google's Generative AI for:
- Natural language processing
- Document analysis
- Legal reasoning and recommendations
- Context-aware responses

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please open an issue in the GitHub repository.
