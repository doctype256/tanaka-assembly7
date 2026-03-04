import * as fs from 'fs';
import * as path from 'path';

export default function StaticPage() {
  return (
    <iframe 
      src="/admin/initial" 
      style={{ width: '100%', height: '100vh', border: 'none' }} 
    />
  );
}