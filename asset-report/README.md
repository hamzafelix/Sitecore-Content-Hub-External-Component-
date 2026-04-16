# Asset Report - Sitecore Content Hub External Component

A Sitecore Content Hub external component that displays a report table of assets with the following fields:
- **Item Name** - The title or identifier of the asset
- **File Name** - The file name of the asset
- **Description** - The asset description

## Features

- 📊 Paginated table display of assets
- 🔄 Sortable columns (click column headers)
- ♻️ Auto-refresh on entity save/delete events
- 🎨 Theme-aware styling using Content Hub CSS variables
- ⚡ Loading and error states
- 📱 Responsive design

## Prerequisites

- Node.js 16+ and npm
- Access to a Sitecore Content Hub instance
- Permissions to upload portal assets or access to a CDN

## Installation

1. Navigate to the component directory:
   ```bash
   cd content-hub-components/asset-report
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the bundle:
   ```bash
   npm run build
   ```

   For development with watch mode:
   ```bash
   npm run watch
   ```

## Deployment

### Option 1: Upload as Portal Asset

1. Build the production bundle:
   ```bash
   npm run build
   ```

2. Upload `dist/bundle.js` to Content Hub:
   - Go to **Manage** → **Portal assets**
   - Upload the `bundle.js` file
   - Wait for renditions to be processed

3. Add the external component to a page:
   - Go to **Manage** → **Pages**
   - Select or create a page
   - Add an **External** page component
   - Select **From asset** and choose the uploaded bundle
   - Configure the component (see Configuration section)

### Option 2: Upload to CDN

1. Build the production bundle:
   ```bash
   npm run build
   ```

2. Upload `dist/bundle.js` to your CDN

3. Add the external component:
   - Select **From path** option
   - Enter the full CDN URL of your bundle

## Configuration

Add the following JSON configuration to the external component:

```json
{
  "title": "Asset Report",
  "pageSize": 20,
  "definitionName": "M.Asset",
  "searchIdentifier": "AssetSearch"
}
```

### Configuration Options

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `title` | string | "Asset Report" | The title displayed above the table |
| `pageSize` | number | 20 | Number of assets per page |
| `definitionName` | string | "M.Asset" | The entity definition to query |
| `searchIdentifier` | string | - | Optional search component identifier |

## Events

The component listens to the following Content Hub events:

- **ENTITY_SAVED** - Refreshes the table when an asset is saved
- **ENTITY_DELETED** - Refreshes the table when an asset is deleted

## Development

### Local Development Server

Run the development server:
```bash
npm run serve
```

This starts a server at `http://localhost:4000` with hot reloading.

### Project Structure

```
asset-report/
├── src/
│   ├── index.tsx           # Entry point with createExternalRoot
│   ├── AssetReportTable.tsx # Main React component
│   ├── types.ts            # TypeScript interfaces
│   └── styles.css          # Component styles
├── dist/                   # Build output
│   └── bundle.js           # Compiled bundle
├── package.json
├── tsconfig.json
├── webpack.config.js
├── config.example.json     # Example configuration
└── README.md
```

## Customization

### Styling

The component uses CSS variables for theming. You can override these in Content Hub or in your custom CSS:

```css
:root {
  --primary-color: #1976d2;
  --primary-dark: #1565c0;
  --text-primary: #333;
  --text-secondary: #666;
  --border-color: #e0e0e0;
  --background-color: #ffffff;
  --header-bg: #f5f5f5;
  --row-hover-bg: #f9f9f9;
  --error-color: #d32f2f;
}
```

### Adding More Fields

To add more fields to the table, modify `AssetReportTable.tsx`:

1. Update the `Asset` interface in `types.ts`
2. Add the property to the query members array
3. Map the property in `fetchAssets`
4. Add a new column to the table header and body

## Troubleshooting

### Bundle Not Loading

- Verify the bundle URL is accessible
- Check browser console for errors
- Ensure all renditions are processed (if using portal asset)

### No Data Displayed

- Verify the `definitionName` matches your asset definition
- Check that assets exist in Content Hub
- Review browser console for API errors

### Styling Issues

- Content Hub Material UI version may differ from your local version
- Use CSS variables instead of direct theme properties
- Test in the actual Content Hub environment

## License

ISC
