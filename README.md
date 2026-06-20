# MapPatterns - Map Pattern Converter

A production-ready SaaS application that converts colored educational maps into monochrome patterned maps suitable for classroom printing. Built for geography teachers and educators.

## Features

- **Smart Color Detection**: Automatically detects color regions in uploaded maps using K-means clustering
- **Multiple Pattern Types**: Dots, stripes (horizontal/vertical/diagonal), crosshatch, rings, and waves
- **Customizable Output**: Adjust pattern density, stroke width, and border thickness
- **Text Preservation**: Automatically preserves black text/labels in the original map
- **High-Quality Export**: 300 DPI PNG output ready for printing
- **Dark/Light Mode**: Full theme support for comfortable editing
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## Tech Stack

### Frontend
- Next.js 16 with App Router
- React 19
- TypeScript
- Tailwind CSS
- shadcn/ui components
- Framer Motion for animations

### Backend
- Python 3.11+
- FastAPI
- OpenCV for image processing
- scikit-learn for color clustering
- Pillow for image manipulation

## Project Structure

```
project/
├── app/                    # Next.js app directory
│   ├── page.tsx           # Landing page
│   ├── convert/page.tsx   # Main converter interface
│   ├── layout.tsx         # Root layout with theme provider
│   └── globals.css        # Global styles and design tokens
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   ├── header.tsx        # Navigation header
│   ├── file-upload.tsx   # Drag-and-drop file upload
│   ├── color-group-card.tsx  # Pattern assignment card
│   ├── image-preview.tsx # Before/after preview
│   ├── export-panel.tsx  # Download panel
│   └── step-indicator.tsx # Progress indicator
├── lib/                  # Utilities and API client
│   ├── api.ts           # Backend API client
│   ├── types.ts         # TypeScript types
│   └── utils.ts         # Utility functions
├── backend/             # Python FastAPI backend
│   ├── app/
│   │   ├── main.py     # FastAPI application
│   │   ├── api/routes.py  # API endpoints
│   │   ├── models/schemas.py  # Pydantic models
│   │   └── services/
│   │       ├── image_processor.py  # Core CV logic
│   │       └── job_manager.py      # Job tracking
│   ├── tests/          # Backend tests
│   ├── requirements.txt
│   └── Dockerfile
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.11+
- pnpm (recommended) or npm

### Frontend Setup

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev
```

The frontend will be available at `http://localhost:3000`.

### Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`.

### Environment Variables

Create a `.env.local` file in the root directory:

```env
# Backend API URL (optional, defaults to localhost:8000)
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload` | Upload an image file |
| POST | `/api/analyze` | Analyze image colors |
| POST | `/api/process` | Apply patterns to image |
| GET | `/api/status/{job_id}` | Get job status |
| GET | `/api/download/{job_id}` | Download processed image |

## Pattern Types

| Pattern | Description |
|---------|-------------|
| Solid | Uniform gray fill |
| Dots | Regular grid of circles |
| Horizontal Stripes | Horizontal parallel lines |
| Vertical Stripes | Vertical parallel lines |
| Diagonal Stripes | 45-degree diagonal lines |
| Crosshatch | Crossed diagonal lines |
| Rings | Dense ring markers |
| Waves | Sinusoidal wave pattern |

## Running Tests

### Backend Tests

```bash
cd backend
pytest -v
```

### Frontend Tests

```bash
pnpm test
```

## Docker Deployment

### Backend

```bash
cd backend
docker build -t mappattern-api .
docker run -p 8000:8000 mappattern-api
```

## Usage Flow

1. **Upload**: Drag and drop a colored map image (PNG/JPG, max 10MB)
2. **Analyze**: The app automatically detects color regions
3. **Customize**: Assign patterns to each color, adjust density and stroke width
4. **Export**: Download the high-resolution patterned map

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - feel free to use this project for educational purposes.

## Acknowledgments

- Built with [Next.js](https://nextjs.org/) and [FastAPI](https://fastapi.tiangolo.com/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Animations powered by [Framer Motion](https://www.framer.com/motion/)
