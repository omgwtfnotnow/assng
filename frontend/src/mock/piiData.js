// Mock PII detection data generator

const PII_TYPES = [
  'Full Name',
  'Address',
  'Date of Birth',
  'ID Number',
  'Phone Number',
  'Email Address',
  'Signature',
  'Photo'
];

const generateRealisticBounds = (type, imageWidth = 800, imageHeight = 600) => {
  // Generate realistic bounding boxes based on typical ID document layouts
  let bounds;
  
  switch (type) {
    case 'Full Name':
      bounds = {
        x: imageWidth * 0.25, // Typically in upper-middle area
        y: imageHeight * 0.35,
        width: imageWidth * 0.35,
        height: imageHeight * 0.06
      };
      break;
      
    case 'Date of Birth':
      bounds = {
        x: imageWidth * 0.25,
        y: imageHeight * 0.45,
        width: imageWidth * 0.25,
        height: imageHeight * 0.05
      };
      break;
      
    case 'ID Number':
      bounds = {
        x: imageWidth * 0.05, // Bottom area for ID numbers
        y: imageHeight * 0.75,
        width: imageWidth * 0.6,
        height: imageHeight * 0.08
      };
      break;
      
    case 'Address':
      bounds = {
        x: imageWidth * 0.25,
        y: imageHeight * 0.55,
        width: imageWidth * 0.4,
        height: imageHeight * 0.12
      };
      break;
      
    case 'Phone Number':
      bounds = {
        x: imageWidth * 0.25,
        y: imageHeight * 0.5,
        width: imageWidth * 0.3,
        height: imageHeight * 0.04
      };
      break;
      
    case 'Email Address':
      bounds = {
        x: imageWidth * 0.25,
        y: imageHeight * 0.52,
        width: imageWidth * 0.4,
        height: imageHeight * 0.04
      };
      break;
      
    case 'Photo':
      bounds = {
        x: imageWidth * 0.08, // Left side for photo
        y: imageHeight * 0.25,
        width: imageWidth * 0.15,
        height: imageHeight * 0.25
      };
      break;
      
    case 'Signature':
      bounds = {
        x: imageWidth * 0.65, // Right side for signature
        y: imageHeight * 0.6,
        width: imageWidth * 0.25,
        height: imageHeight * 0.1
      };
      break;
      
    default:
      // Fallback to random positioning with smaller variation
      bounds = {
        x: imageWidth * (0.2 + Math.random() * 0.5),
        y: imageHeight * (0.3 + Math.random() * 0.4),
        width: imageWidth * (0.15 + Math.random() * 0.25),
        height: imageHeight * (0.04 + Math.random() * 0.06)
      };
  }
  
  // Add slight random variation to make it more realistic
  const variation = 0.05;
  bounds.x += (Math.random() - 0.5) * variation * imageWidth;
  bounds.y += (Math.random() - 0.5) * variation * imageHeight;
  
  return {
    x: Math.round(Math.max(0, bounds.x)),
    y: Math.round(Math.max(0, bounds.y)),
    width: Math.round(bounds.width),
    height: Math.round(bounds.height)
  };
};

const generateMockPII = (fileName) => {
  // Determine PII types based on file name or random selection
  const detectedTypes = [];
  const numItems = Math.floor(Math.random() * 4) + 3; // 3-6 items
  
  // Always include some common PII types
  const commonTypes = ['Full Name', 'Date of Birth', 'ID Number'];
  const shuffledCommon = [...commonTypes].sort(() => Math.random() - 0.5);
  
  // Add 2-3 common types
  detectedTypes.push(...shuffledCommon.slice(0, Math.min(3, numItems)));
  
  // Fill remaining slots with other types
  const remainingTypes = PII_TYPES.filter(type => !detectedTypes.includes(type));
  const additionalCount = numItems - detectedTypes.length;
  
  if (additionalCount > 0) {
    const shuffledRemaining = [...remainingTypes].sort(() => Math.random() - 0.5);
    detectedTypes.push(...shuffledRemaining.slice(0, additionalCount));
  }
  
  // Generate mock detection results
  const detectedPII = detectedTypes.map((type, index) => ({
    id: `pii_${index + 1}`,
    type: type,
    confidence: Math.round(Math.random() * 20 + 75), // 75-95% confidence
    bounds: generateRealisticBounds(type, 800, 600), // Use realistic bounds
    text: generateMockText(type)
  }));
  
  return detectedPII;
};

const generateMockText = (type) => {
  const mockTexts = {
    'Full Name': ['John Doe', 'Jane Smith', 'Michael Johnson', 'Sarah Wilson'],
    'Address': ['123 Main St, City, State 12345', '456 Oak Ave, Town, ST 67890'],
    'Date of Birth': ['01/15/1985', '12/03/1990', '07/22/1982'],
    'ID Number': ['****-****-1234', 'ID: ****5678', '****-****-9012'],
    'Phone Number': ['(555) ***-1234', '+1 *** *** 5678'],
    'Email Address': ['j***@email.com', '****@domain.com'],
    'Signature': ['[Signature Detected]', '[Handwritten Signature]'],
    'Photo': ['[Photo/Portrait Detected]', '[ID Photo]']
  };
  
  const options = mockTexts[type] || ['[Detected Text]'];
  return options[Math.floor(Math.random() * options.length)];
};

export const mockPIIDetection = (fileName = 'image.jpg') => {
  // Simulate processing delay and generate results
  const detectedPII = generateMockPII(fileName);
  
  return {
    success: true,
    fileName: fileName,
    detectedPII: detectedPII,
    confidence: Math.round(detectedPII.reduce((acc, pii) => acc + pii.confidence, 0) / detectedPII.length),
    processingTime: Math.round(Math.random() * 1500 + 800), // 800-2300ms
    timestamp: new Date().toISOString(),
    metadata: {
      imageFormat: fileName.split('.').pop().toUpperCase(),
      totalPIIFound: detectedPII.length,
      riskLevel: detectedPII.length > 4 ? 'High' : detectedPII.length > 2 ? 'Medium' : 'Low'
    }
  };
};

export default mockPIIDetection;