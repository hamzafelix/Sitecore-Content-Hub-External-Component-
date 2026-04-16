import React, { useState, useEffect, useCallback } from "react";
import { Asset, ComponentConfig, NotifierApi, ThemeObject } from "./types";
import "./styles.css";

interface AssetReportTableProps {
  client: any;
  config: ComponentConfig;
  notifier: NotifierApi;
  theme: ThemeObject;
}

const AssetReportTable: React.FC<AssetReportTableProps> = ({
  client,
  config,
  notifier,
  theme,
}) => {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [exporting, setExporting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [sortField, setSortField] = useState<keyof Asset>("itemName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const pageSize = 20;
  const definitionName = config.definitionName || "M.Asset";
  const title = config.title || "Asset Report";

  const mapItemToAsset = (item: any): any => {
    const properties = item.properties || {};
    const systemProps = item.systemProperties || item.system_properties || {};

    const getPropertyValue = (propName: string): string => {
      const prop = properties[propName];
      if (!prop) return "";

      if (typeof prop === "string") {
        return prop;
      }
      if (prop.Invariant !== undefined) {
        return String(prop.Invariant || "");
      }
      if (prop.invariant !== undefined) {
        return String(prop.invariant || "");
      }
      if (prop["en-US"] !== undefined) {
        return String(prop["en-US"] || "");
      }
      const values = Object.values(prop);
      if (values.length > 0) {
        return String(values[0] || "");
      }
      return "";
    };

    const getNumericPropertyValue = (propName: string): number | null => {
      const prop = properties[propName];
      if (prop === null || prop === undefined) return null;

      if (typeof prop === "number") {
        return prop;
      }
      if (typeof prop === "string") {
        const num = parseInt(prop, 10);
        return isNaN(num) ? null : num;
      }
      if (prop.Invariant !== undefined) {
        const num = parseInt(String(prop.Invariant), 10);
        return isNaN(num) ? null : num;
      }
      if (prop.invariant !== undefined) {
        const num = parseInt(String(prop.invariant), 10);
        return isNaN(num) ? null : num;
      }
      const values = Object.values(prop);
      if (values.length > 0 && values[0] !== null && values[0] !== undefined) {
        const num = parseInt(String(values[0]), 10);
        return isNaN(num) ? null : num;
      }
      return null;
    };

    const fileName = getPropertyValue("FileName") ||
      getPropertyValue("Filename") ||
      getPropertyValue("filename") ||
      "";

    const fileExtension = getPropertyValue("FileExtension") ||
      getPropertyValue("Extension") ||
      getPropertyValue("extension") ||
      "";

    const isPdf = fileName.toLowerCase().endsWith(".pdf") ||
      fileExtension.toLowerCase() === "pdf" ||
      fileExtension.toLowerCase() === ".pdf";

    let pageCount: number | null = null;

    if (properties["FileProperties"]?.properties?.pages !== undefined) {
      const pages = properties["FileProperties"].properties.pages;
      pageCount = parseInt(String(pages), 10);
      if (isNaN(pageCount)) pageCount = null;
    }

    if (pageCount === null) {
      pageCount = getNumericPropertyValue("Pages") ||
        getNumericPropertyValue("pages") ||
        getNumericPropertyValue("PageCount") ||
        getNumericPropertyValue("pageCount");
    }

    let publicLinkRelationHref: string | null = null;
    const relations = item.relations || {};

    if (relations["AssetToPublicLink"]) {
      const relData = relations["AssetToPublicLink"];
      if (relData.href) {
        publicLinkRelationHref = relData.href;
      }
    }

    return {
      id: item.id || systemProps?.id || 0,
      itemName: getPropertyValue("Title") ||
        getPropertyValue("title") ||
        systemProps?.identifier ||
        item.identifier ||
        `Asset ${item.id}`,
      fileName: fileName,
      description: getPropertyValue("Description") ||
        getPropertyValue("description") ||
        "",
      pageCount: isPdf ? pageCount : null,
      isPdf: isPdf,
      publicLink: null as string | null,
      _publicLinkRelationHref: publicLinkRelationHref,
    };
  };

  const fetchPublicLink = async (asset: any): Promise<any> => {
    if (!asset._publicLinkRelationHref) {
      return { ...asset, publicLink: null };
    }

    try {
      const relationResponse = await client.raw.getAsync(asset._publicLinkRelationHref);
      const relationData = relationResponse?.content || relationResponse;

      const children = relationData?.children || relationData?.parents || [];
      if (children.length > 0) {
        const mostRecentChild = children[children.length - 1];
        const publicLinkEntityHref = mostRecentChild?.href;

        if (publicLinkEntityHref) {
          const publicLinkResponse = await client.raw.getAsync(publicLinkEntityHref);
          const publicLinkData = publicLinkResponse?.content || publicLinkResponse;

          const relativeUrl = publicLinkData?.properties?.RelativeUrl ||
            publicLinkData?.properties?.relative_url ||
            publicLinkData?.properties?.Url ||
            publicLinkData?.properties?.url;

          if (relativeUrl) {
            const baseUrl = window.location.origin;
            return {
              ...asset,
              publicLink: `${baseUrl}/api/public/content/${relativeUrl}`,
              _publicLinkRelationHref: undefined
            };
          }

          if (publicLinkData?.self?.href) {
            return {
              ...asset,
              publicLink: publicLinkData.self.href,
              _publicLinkRelationHref: undefined
            };
          }
        }
      }
    } catch (err) {
      // Error fetching public link, continue without it
    }

    return { ...asset, publicLink: null, _publicLinkRelationHref: undefined };
  };

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      let response: any = null;
      const skip = currentPage * pageSize;

      if (client?.raw?.getAsync) {
        const queryUrl = `/api/entities/query?query=Definition.Name=='${definitionName}'&skip=${skip}&take=${pageSize}`;
        try {
          response = await client.raw.getAsync(queryUrl);
        } catch (e) {
          // raw.getAsync failed, try fetch
        }
      }

      if (!response) {
        try {
          const fetchResponse = await fetch(`/api/entities/query?query=Definition.Name=='${definitionName}'&skip=${skip}&take=${pageSize}`);
          response = await fetchResponse.json();
        } catch (e) {
          // fetch failed
        }
      }

      const data = response?.content || response?.data || response;
      const items = data?.items || data?.entities || [];
      const total = data?.total_items || data?.totalNumberOfResults || data?.total || items.length;

      if (items.length > 0) {
        const mappedAssets = items.map(mapItemToAsset);
        const assetsWithPublicLinks = await Promise.all(mappedAssets.map(fetchPublicLink));
        const finalAssets: Asset[] = assetsWithPublicLinks.map(
          ({ _publicLinkRelationHref, ...asset }: any) => asset as Asset
        );

        setAssets(finalAssets);
        setTotalCount(total);
      } else {
        setAssets([]);
        setTotalCount(total);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch assets";
      setError(errorMessage);
      notifier.notifyError(`Error loading assets: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  }, [client, currentPage, definitionName, notifier]);

  const fetchAllAssets = async (): Promise<Asset[]> => {
    const allItems: any[] = [];
    let skip = 0;
    const batchSize = 100;
    let total = 0;
    let hasMore = true;

    while (hasMore) {
      let response: any = null;

      if (client?.raw?.getAsync) {
        const queryUrl = `/api/entities/query?query=Definition.Name=='${definitionName}'&skip=${skip}&take=${batchSize}`;
        try {
          response = await client.raw.getAsync(queryUrl);
        } catch (e) {
          break;
        }
      }

      if (!response) {
        try {
          const fetchResponse = await fetch(`/api/entities/query?query=Definition.Name=='${definitionName}'&skip=${skip}&take=${batchSize}`);
          response = await fetchResponse.json();
        } catch (e) {
          break;
        }
      }

      const data = response?.content || response?.data || response;
      const items = data?.items || data?.entities || [];

      if (skip === 0) {
        total = data?.total_items || data?.totalNumberOfResults || data?.total || 0;
      }

      if (items.length === 0) {
        hasMore = false;
      } else {
        allItems.push(...items);
        skip += batchSize;
        hasMore = allItems.length < total;
      }
    }

    const mappedAssets = allItems.map(mapItemToAsset);
    const assetsWithPublicLinks = await Promise.all(mappedAssets.map(fetchPublicLink));
    return assetsWithPublicLinks.map(
      ({ _publicLinkRelationHref, ...asset }: any) => asset as Asset
    );
  };

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  useEffect(() => {
    const handleEntitySaved = (evt: Event) => {
      const { definitionName: savedDefinition } = (
        evt as CustomEvent<{ definitionName: string; id: number }>
      ).detail;

      if (savedDefinition === definitionName) {
        fetchAssets();
        notifier.notifyInfo("Asset list refreshed");
      }
    };

    const handleEntityDeleted = (evt: Event) => {
      const { definitionName: deletedDefinition } = (
        evt as CustomEvent<{ definitionName: string; id?: number }>
      ).detail;

      if (deletedDefinition === definitionName) {
        fetchAssets();
        notifier.notifyInfo("Asset list refreshed");
      }
    };

    window.addEventListener("ENTITY_SAVED", handleEntitySaved);
    window.addEventListener("ENTITY_DELETED", handleEntityDeleted);

    return () => {
      window.removeEventListener("ENTITY_SAVED", handleEntitySaved);
      window.removeEventListener("ENTITY_DELETED", handleEntityDeleted);
    };
  }, [definitionName, fetchAssets, notifier]);

  const handleSort = (field: keyof Asset) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const sortedAssets = [...assets].sort((a, b) => {
    const aValue = a[sortField]?.toString().toLowerCase() || "";
    const bValue = b[sortField]?.toString().toLowerCase() || "";

    if (sortDirection === "asc") {
      return aValue.localeCompare(bValue);
    }
    return bValue.localeCompare(aValue);
  });

  const totalPages = Math.ceil(totalCount / pageSize);

  const handlePreviousPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleRefresh = () => {
    fetchAssets();
    notifier.notifySuccess("Asset list refreshed");
  };

  const handleExportCsv = async () => {
    if (totalCount === 0) {
      notifier.notifyWarning("No data to export");
      return;
    }

    setExporting(true);
    notifier.notifyInfo("Fetching all assets for export...");

    try {
      const allAssets = await fetchAllAssets();

      const escapeField = (field: string | number | null): string => {
        if (field === null || field === undefined) return "";
        const str = String(field);
        if (str.includes(",") || str.includes('"') || str.includes("\n")) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const headers = ["Item Name", "File Name", "Description", "PDF Pages", "Public Link"];
      const rows = allAssets.map((asset) => [
        escapeField(asset.itemName),
        escapeField(asset.fileName),
        escapeField(asset.description),
        escapeField(asset.isPdf ? (asset.pageCount !== null ? asset.pageCount : "") : ""),
        escapeField(asset.publicLink || ""),
      ]);

      const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `Asset_Report_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      notifier.notifySuccess(`Exported ${allAssets.length} assets to CSV`);
    } catch (err) {
      notifier.notifyError("Failed to export assets");
    } finally {
      setExporting(false);
    }
  };

  const getSortIndicator = (field: keyof Asset) => {
    if (sortField !== field) return "";
    return sortDirection === "asc" ? " ▲" : " ▼";
  };

  if (loading && assets.length === 0) {
    return (
      <div className="asset-report-container">
        <div className="asset-report-loading">
          <div className="loading-spinner"></div>
          <span>Loading assets...</span>
        </div>
      </div>
    );
  }

  if (error && assets.length === 0) {
    return (
      <div className="asset-report-container">
        <div className="asset-report-error">
          <span className="error-icon">⚠</span>
          <span>{error}</span>
          <button onClick={handleRefresh} className="retry-button">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="asset-report-container">
      <div className="asset-report-header">
        <h2
          className="asset-report-title"
          style={{ color: theme?.palette?.primary?.main || "#1976d2" }}
        >
          {title}
        </h2>
        <div className="asset-report-actions">
          <span className="asset-count">
            {totalCount} asset{totalCount !== 1 ? "s" : ""} total
          </span>
          <button
            onClick={handleExportCsv}
            className="export-button"
            disabled={loading || exporting || totalCount === 0}
            title="Export all assets to CSV"
          >
            {exporting ? "Exporting..." : "⬇ Export CSV"}
          </button>
          <button
            onClick={handleRefresh}
            className="refresh-button"
            disabled={loading || exporting}
            title="Refresh asset list"
          >
            {loading ? "..." : "⟳"} Refresh
          </button>
        </div>
      </div>

      <div className="asset-report-table-wrapper">
        <table className="asset-report-table">
          <thead>
            <tr>
              <th
                onClick={() => handleSort("itemName")}
                className="sortable-header"
              >
                Item Name{getSortIndicator("itemName")}
              </th>
              <th
                onClick={() => handleSort("fileName")}
                className="sortable-header"
              >
                File Name{getSortIndicator("fileName")}
              </th>
              <th
                onClick={() => handleSort("description")}
                className="sortable-header"
              >
                Description{getSortIndicator("description")}
              </th>
              <th className="sortable-header">
                PDF Pages
              </th>
              <th className="sortable-header">
                Public Link
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedAssets.length === 0 ? (
              <tr>
                <td colSpan={5} className="no-data">
                  No assets found
                </td>
              </tr>
            ) : (
              sortedAssets.map((asset) => (
                <tr key={asset.id}>
                  <td className="item-name-cell">{asset.itemName}</td>
                  <td className="file-name-cell">{asset.fileName}</td>
                  <td className="description-cell">{asset.description}</td>
                  <td className="page-count-cell">
                    {asset.isPdf && asset.pageCount !== null ? asset.pageCount : ""}
                  </td>
                  <td className="public-link-cell">
                    {asset.publicLink ? (
                      <a
                        href={asset.publicLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={asset.publicLink}
                      >
                        View Link
                      </a>
                    ) : ""}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="asset-report-pagination">
          <button
            onClick={handlePreviousPage}
            disabled={currentPage === 0 || loading || exporting}
            className="pagination-button"
          >
            ← Previous
          </button>
          <span className="pagination-info">
            Page {currentPage + 1} of {totalPages}
          </span>
          <button
            onClick={handleNextPage}
            disabled={currentPage >= totalPages - 1 || loading || exporting}
            className="pagination-button"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
};

export default AssetReportTable;
