/**
 * Curated Sample Leaf Images for Crop Disease Detection
 * Combines photorealistic botanical macro images generated for the workspace
 * with embedded fallback constants.
 */
import sampleRiceBlastImg from '../assets/images/sample_rice_blast_1795852068673.jpg';
import sampleBacterialBlightImg from '../assets/images/sample_bacterial_blight_1795852069697.jpg';
import sampleBrownSpotImg from '../assets/images/sample_brown_spot_1795852069829.jpg';
import sampleHealthyRiceImg from '../assets/images/sample_healthy_rice_1795852070438.jpg';
import sampleCottonBlightImg from '../assets/images/sample_cotton_blight_1795852070781.jpg';
import sampleTomatoBlightImg from '../assets/images/sample_tomato_blight_1795852070713.jpg';
import type { SampleLeafItem } from './sampleLeafFilters.ts';

export type PresetSampleLeaf = SampleLeafItem;

export const RICE_BLAST_DATA_URL = sampleRiceBlastImg;
export const BACTERIAL_BLIGHT_DATA_URL = sampleBacterialBlightImg;
export const BROWN_SPOT_DATA_URL = sampleBrownSpotImg;
export const HEALTHY_RICE_DATA_URL = sampleHealthyRiceImg;

export const NON_LEAF_DATA_URL = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <rect width="200" height="200" fill="#334155"/>
  <rect x="25" y="25" width="70" height="70" fill="#64748b" stroke="#94a3b8" stroke-width="4"/>
  <rect x="105" y="25" width="70" height="70" fill="#475569" stroke="#94a3b8" stroke-width="4"/>
  <circle cx="100" cy="140" r="35" fill="#1e293b" stroke="#0ea5e9" stroke-width="6"/>
  <path d="M10,190 L190,10" stroke="#f43f5e" stroke-width="4"/>
</svg>`;

export const PRESET_SAMPLE_LEAVES: PresetSampleLeaf[] = [
  {
    id: 'rice-blast',
    name: 'Rice Blast',
    crop: 'Rice (Paddy)',
    symptomTag: 'Fungal · Severe',
    description: 'Diamond-shaped necrotic lesions with gray centers and yellow halos',
    fileName: 'field_rice_blast_leaf.jpg',
    dataUrl: sampleRiceBlastImg,
  },
  {
    id: 'bacterial-blight',
    name: 'Bacterial Leaf Blight',
    crop: 'Rice (Paddy)',
    symptomTag: 'Bacterial · Moderate',
    description: 'Wavy yellow-straw streaks spreading inward from leaf margins',
    fileName: 'rice_bacterial_leaf_blight.jpg',
    dataUrl: sampleBacterialBlightImg,
  },
  {
    id: 'brown-spot',
    name: 'Brown Spot',
    crop: 'Rice (Paddy)',
    symptomTag: 'Fungal · Moderate',
    description: 'Scattered circular dark-brown spots with narrow yellow margins',
    fileName: 'rice_brown_spot_foliar.jpg',
    dataUrl: sampleBrownSpotImg,
  },
  {
    id: 'healthy-rice',
    name: 'Healthy Rice Leaf',
    crop: 'Rice (Paddy)',
    symptomTag: 'Healthy Foliage',
    description: 'Uniform emerald-green leaf blade with clear veins and no lesions',
    fileName: 'healthy_rice_foliage.jpg',
    dataUrl: sampleHealthyRiceImg,
  },
  {
    id: 'cotton-blight',
    name: 'Cotton Bacterial Blight',
    crop: 'Cotton',
    symptomTag: 'Bacterial · Pilot',
    description: 'Angular dark-brown spots bounded by minor veins on cotton foliage',
    fileName: 'cotton_bacterial_blight.jpg',
    dataUrl: sampleCottonBlightImg,
  },
  {
    id: 'tomato-early-blight',
    name: 'Tomato Early Blight',
    crop: 'Tomato',
    symptomTag: 'Fungal · Pilot',
    description: 'Concentric brown target-ring lesions with bright yellow halos',
    fileName: 'tomato_early_blight.jpg',
    dataUrl: sampleTomatoBlightImg,
  },
];
