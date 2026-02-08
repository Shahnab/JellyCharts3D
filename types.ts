export interface ChartDataPoint {
  id: string;
  label: string;
  value: number;
}

export interface Dataset {
  id: string;
  name: string;
  color: string;
  data: ChartDataPoint[];
}