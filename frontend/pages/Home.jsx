import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import "./style/home.css";
import DEFAULT_NO_IMAGE from "../public/assets/default_icon_listing.png";
import loaderGif from "../public/assets/loader.gif";
import axios from "axios";
import urlJoin from "url-join";

const EXAMPLE_MAIN_URL = window.location.origin;

export const Home = () => {
  const [pageLoading, setPageLoading] = useState(false);
  const [productList, setProductList] = useState([]);
  const { application_id, company_id } = useParams();

  useEffect(() => {
    isApplicationLaunch() ? fetchApplicationProducts() : fetchProducts();
  }, [application_id]);

  const isApplicationLaunch = () => !!application_id;

  const fetchProducts = async () => {
    setPageLoading(true);
    try {
      const { data } = await axios.get(urlJoin(EXAMPLE_MAIN_URL, "/api/products"), {
        headers: { "x-company-id": company_id },
      });
      console.log("APP PRODUCTS:", data.items);
      setProductList(data.items || []);
    } catch (e) {
      console.error("Error fetching products:", e);
    } finally {
      setPageLoading(false);
    }
  };

  const fetchApplicationProducts = async () => {
    setPageLoading(true);
    try {
      const { data } = await axios.get(
        urlJoin(EXAMPLE_MAIN_URL, `/api/products/application/${application_id}`),
        { headers: { "x-company-id": company_id } }
      );
      console.log("APP PRODUCTS:", data.items);
      setProductList(data.items || []);
    } catch (e) {
      console.error("Error fetching application products:", e);
    } finally {
      setPageLoading(false);
    }
  };

  const productProfileImage = (media) => {
    if (!media || !media.length) return DEFAULT_NO_IMAGE;
    const profileImg = media.find((m) => m.type === "image");
    return profileImg?.url || DEFAULT_NO_IMAGE;
  };

  const validateProduct = (product) => {
    const issues = [];

    if (!product.media || product.media.length === 0) issues.push("Missing Images");
    if (!product.brand?.name) issues.push("Missing Brand");
    if (!product.category_slug) issues.push("Missing Category");
    if (!product.item_code) issues.push("Missing Item Code");
    if (!product.description) issues.push("Missing Description");
    if (!product.short_description) issues.push("Missing Short Description");
    if (!product.hs_code) issues.push("Missing HS Code");
    if (!product.sizes || product.sizes.length === 0) issues.push("Missing Variants");
    if (product.is_active === false) issues.push("Inactive Product");

    let status = "Ready";

    if (issues.length >= 3) {
      status = "Blocked";
    } else if (issues.length > 0) {
      status = "At Risk";
    }

    return { status, issues };
  };

  const report = productList.map((product) => ({
    ...product,
    validation: validateProduct(product),
  }));

  const readyCount = report.filter((p) => p.validation.status === "Ready").length;
  const atRiskCount = report.filter((p) => p.validation.status === "At Risk").length;
  const blockedCount = report.filter((p) => p.validation.status === "Blocked").length;
  const emptyCollectionsCount = 0;

  const readinessScore = productList.length
    ? Math.round((readyCount / productList.length) * 100)
    : 0;

  const exportReport = () => {
    const rows = [
      ["Product Name", "Item Code", "Brand", "Category", "Status", "Issues"],
      ...report.map((product) => [
        product.name || "",
        product.item_code || "",
        product.brand?.name || "",
        product.category_slug || "",
        product.validation.status,
        product.validation.issues.join(" | ") || "No issues",
      ]),
    ];

    const csv = rows.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "catalog-readiness-report.csv";
    link.click();
  };

  const sendCatalogAlert = async (product) => {
    try {
      const response = await axios.post(
        urlJoin(EXAMPLE_MAIN_URL, "/api/send-catalog-alert"),
        {
          product_name: product.name,
          status: product.validation.status,
          issue: product.validation.issues.join(", ") || "No Issues",
        },
        {
          headers: {
            "x-company-id": company_id,
          },
        }
      );

      console.log("Alert Sent:", response.data);
      alert("Catalog alert sent successfully!");
    } catch (error) {
      console.error("Error sending catalog alert:", error);
      alert("Failed to send catalog alert");
    }
  };

  return (
    <>
      {pageLoading ? (
        <div className="loader">
          <img src={loaderGif} alt="loader" />
        </div>
      ) : (
        <div className="catalog-validator">
          <div className="validator-header">
            <div>
              <p className="eyebrow">UrbanKick Admin Tool</p>
              <h1>Catalog Readiness Validator</h1>
              <p className="subtitle">
                Product health monitoring, catalog validation and go-live readiness
                checks for UrbanKick.
              </p>
            </div>

            <button className="export-btn" onClick={exportReport}>
              Export Report
            </button>
          </div>

          <div className="summary-grid">
            <div className="summary-card total">
              <p>Total Products</p>
              <h2>{productList.length}</h2>
            </div>

            <div className="summary-card total">
              <p>Readiness Score</p>
              <h2>{readinessScore}%</h2>
            </div>

            <div className="summary-card ready">
              <p>Ready</p>
              <h2>{readyCount}</h2>
            </div>

            <div className="summary-card risk">
              <p>At Risk</p>
              <h2>{atRiskCount}</h2>
            </div>

            <div className="summary-card blocked">
              <p>Blocked</p>
              <h2>{blockedCount}</h2>
            </div>

            <div className="summary-card total">
              <p>Empty Collections</p>
              <h2>{emptyCollectionsCount}</h2>
            </div>
          </div>

          <div className="validator-table">
            <div className="table-head">
              <span>Product</span>
              <span>Category</span>
              <span>Status</span>
              <span>Issues</span>
              <span>Action</span>
            </div>

            {report.map((product, index) => (
              <div className="table-row" key={index}>
                <div className="product-info">
                  <img src={productProfileImage(product.media)} alt={product.name} />
                  <div>
                    <h3>{product.name}</h3>
                    <p>Item Code: {product.item_code || "Missing"}</p>
                    <p>Brand: {product.brand?.name || "Missing"}</p>
                  </div>
                </div>

                <div>{product.category_slug || "Missing"}</div>

                <div>
                  <span
                    className={`status ${product.validation.status
                      .toLowerCase()
                      .replace(" ", "-")}`}
                  >
                    {product.validation.status}
                  </span>
                </div>

                <div className="issues">
                  {product.validation.issues.length
                    ? product.validation.issues.join(", ")
                    : "No issues"}
                </div>

                <div>
                  <button
                    className="export-btn"
                    onClick={() => sendCatalogAlert(product)}
                  >
                    Send Alert
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};