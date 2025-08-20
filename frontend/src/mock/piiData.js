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
  // Generate realistic bounding boxes based on typical Aadhaar card layouts
  let bounds;
  
  switch (type) {
    case 'Full Name':
      bounds = {
        x: imageWidth * 0.44, // Name position in Aadhaar cards
        y: imageHeight * 0.55,
        width: imageWidth * 0.25,
        height: imageHeight * 0.04
      };
      break;
      
    case 'Date of Birth':
      bounds = {
        x: imageWidth * 0.55, // DOB position
        y: imageHeight * 0.625,
        width: imageWidth * 0.19,
        height: imageHeight * 0.033
      };
      break;
      
    case 'Aadhaar Number':
      bounds = {
        x: imageWidth * 0.44, // Bottom Aadhaar number
        y: imageHeight * 0.85,
        width: imageWidth * 0.5,
        height: imageHeight * 0.058
      };
      break;
      
    case 'Address':
      bounds = {
        x: imageWidth * 0.44,
        y: imageHeight * 0.73,
        width: imageWidth * 0.375,
        height: imageHeight * 0.1
      };
      break;
      
    case 'Phone Number':
      bounds = {
        x: imageWidth * 0.44,
        y: imageHeight * 0.67,
        width: imageWidth * 0.225,
        height: imageHeight * 0.03
      };
      break;
      
    case 'Email Address':
      bounds = {
        x: imageWidth * 0.44,
        y: imageHeight * 0.7,
        width: imageWidth * 0.31,
        height: imageHeight * 0.03
      };
      break;
      
    case 'Photo':
      bounds = {
        x: imageWidth * 0.275, // Left side photo area
        y: imageHeight * 0.55,
        width: imageWidth * 0.15,
        height: imageHeight * 0.27
      };
      break;
      
    case 'Signature':
      bounds = {
        x: imageWidth * 0.7, // Right side signature area
        y: imageHeight * 0.75,
        width: imageWidth * 0.2,
        height: imageHeight * 0.08
      };
      break;
      
    default:
      // More accurate fallback positioning
      bounds = {
        x: imageWidth * 0.44,
        y: imageHeight * 0.6,
        width: imageWidth * 0.25,
        height: imageHeight * 0.04
      };
  }
  
  // Add slight random variation (±2% of image dimensions)
  const variationX = 0.02;
  const variationY = 0.01;
  bounds.x += (Math.random() - 0.5) * variationX * imageWidth;
  bounds.y += (Math.random() - 0.5) * variationY * imageHeight;
  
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