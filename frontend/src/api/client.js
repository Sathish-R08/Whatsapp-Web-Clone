import axios from "axios";
import { apiBaseUrl, apiTimeoutMs } from "../config/api.js";

export const backendUrl = apiBaseUrl;

export const api = axios.create({
  baseURL: backendUrl,
  timeout: apiTimeoutMs,
  headers: {
    "Content-Type": "application/json",
  },
});
