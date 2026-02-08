import { Dataset } from '../types';

const MOCK_DATASETS: Dataset[] = [
  {
    id: 'metrics',
    name: 'Growth Metrics',
    color: '#0ea5e9', // Sky 500 - Light Blue
    data: [
      { id: 'm1', label: '2015', value: 30 },
      { id: 'm2', label: '2016', value: 45 },
      { id: 'm3', label: '2017', value: 40 },
      { id: 'm4', label: '2018', value: 60 },
      { id: 'm5', label: '2019', value: 55 },
      { id: 'm6', label: '2020', value: 75 },
      { id: 'm7', label: '2021', value: 85 },
      { id: 'm8', label: '2022', value: 95 },
      { id: 'm9', label: '2023', value: 110 },
      { id: 'm10', label: '2024', value: 125 },
    ]
  },
  {
    id: 'revenue',
    name: 'Revenue Streams',
    color: '#d946ef', // Fuchsia 500 - Light Purple
    data: [
      { id: 'r1', label: 'Ads', value: 65 },
      { id: 'r2', label: 'Sub', value: 85 },
      { id: 'r3', label: 'Ent', value: 55 },
      { id: 'r4', label: 'Gov', value: 70 },
      { id: 'r5', label: 'Edu', value: 90 },
      { id: 'r6', label: 'Smb', value: 45 },
      { id: 'r7', label: 'Ind', value: 60 },
      { id: 'r8', label: 'Oth', value: 30 },
    ]
  },
  {
    id: 'sales',
    name: 'Regional Sales',
    color: '#f43f5e', // Rose 500 - Light Red/Pink
    data: [
      { id: 's1', label: 'NA', value: 95 },
      { id: 's2', label: 'EU', value: 80 },
      { id: 's3', label: 'APAC', value: 75 },
      { id: 's4', label: 'LATAM', value: 60 },
      { id: 's5', label: 'MEA', value: 50 },
      { id: 's6', label: 'SA', value: 45 },
      { id: 's7', label: 'ANZ', value: 55 },
      { id: 's8', label: 'CIS', value: 35 },
      { id: 's9', label: 'ANT', value: 20 },
    ]
  }
];

export const getDatasets = async (): Promise<Dataset[]> => {
  // Simulate API latency
  return new Promise((resolve) => {
    setTimeout(() => resolve(MOCK_DATASETS), 500);
  });
};