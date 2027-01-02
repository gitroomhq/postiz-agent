import fetch, { FormData } from 'node-fetch';

export interface PostizConfig {
  apiKey: string;
  apiUrl?: string;
}

export class PostizAPI {
  private apiKey: string;
  private apiUrl: string;

  constructor(config: PostizConfig) {
    this.apiKey = config.apiKey;
    this.apiUrl = config.apiUrl || 'https://api.postiz.com';
  }

  private async request(endpoint: string, options: any = {}) {
    const url = `${this.apiUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      Authorization: this.apiKey,
      ...options.headers,
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`API Error (${response.status}): ${error}`);
      }

      return await response.json();
    } catch (error: any) {
      throw new Error(`Request failed: ${error.message}`);
    }
  }

  async createPost(data: any) {
    return this.request('/public/v1/posts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async listPosts(filters: any = {}) {
    const queryString = new URLSearchParams(
      Object.entries(filters).reduce((acc, [key, value]) => {
        if (value !== undefined && value !== null) {
          acc[key] = String(value);
        }
        return acc;
      }, {} as Record<string, string>)
    ).toString();

    const endpoint = queryString
      ? `/public/v1/posts?${queryString}`
      : '/public/v1/posts';

    return this.request(endpoint, {
      method: 'GET',
    });
  }

  async deletePost(id: string) {
    return this.request(`/public/v1/posts/${id}`, {
      method: 'DELETE',
    });
  }

  async listMedia(page?: number, search?: string) {
    const params = new URLSearchParams();
    if (page) params.append('page', String(page));
    if (search) params.append('search', search);
    const queryString = params.toString();
    return this.request(
      queryString ? `/public/v1/media?${queryString}` : '/public/v1/media',
      { method: 'GET' }
    );
  }

  async getMediaStatus(id: string) {
    return this.request(`/public/v1/media/${id}/status`, {
      method: 'GET',
    });
  }

  async upload(file: Buffer, filename: string, adjust?: boolean) {
    const formData = new FormData();
    const extension = filename.split('.').pop()?.toLowerCase() || '';

    // Determine MIME type based on file extension
    const mimeTypes: Record<string, string> = {
      // Images
      'png': 'image/png',
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'gif': 'image/gif',
      'webp': 'image/webp',
      'svg': 'image/svg+xml',
      'bmp': 'image/bmp',
      'ico': 'image/x-icon',

      // Videos
      'mp4': 'video/mp4',
      'mov': 'video/quicktime',
      'avi': 'video/x-msvideo',
      'mkv': 'video/x-matroska',
      'webm': 'video/webm',
      'flv': 'video/x-flv',
      'wmv': 'video/x-ms-wmv',
      'm4v': 'video/x-m4v',
      'mpeg': 'video/mpeg',
      'mpg': 'video/mpeg',
      '3gp': 'video/3gpp',

      // Audio
      'mp3': 'audio/mpeg',
      'wav': 'audio/wav',
      'ogg': 'audio/ogg',
      'aac': 'audio/aac',
      'flac': 'audio/flac',
      'm4a': 'audio/mp4',

      // Documents
      'pdf': 'application/pdf',
      'doc': 'application/msword',
      'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };

    const type = mimeTypes[extension] || 'application/octet-stream';

    const blob = new Blob([file], { type });
    if (adjust) formData.append('adjust', 'true');
    formData.append('file', blob, filename);

    const url = `${this.apiUrl}/public/v1/upload`;
    const response = await fetch(url, {
      method: 'POST',
      // @ts-ignore
      body: formData,
      headers: {
        Authorization: this.apiKey,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Upload failed (${response.status}): ${error}`);
    }

    return await response.json();
  }

  async getMissingContent(postId: string) {
    return this.request(`/public/v1/posts/${postId}/missing`, {
      method: 'GET',
    });
  }

  async updateReleaseId(postId: string, releaseId: string) {
    return this.request(`/public/v1/posts/${postId}/release-id`, {
      method: 'PUT',
      body: JSON.stringify({ releaseId }),
    });
  }

  async changePostStatus(postId: string, status: 'draft' | 'schedule') {
    return this.request(`/public/v1/posts/${postId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  }

  async updatePostAttachments(
    postId: string,
    attachments: { id: string; path: string; alt?: string }[]
  ) {
    return this.request(`/public/v1/posts/${postId}/attachments`, {
      method: 'PUT',
      body: JSON.stringify({ attachments }),
    });
  }

  async updatePostSettings(postId: string, settings: Record<string, any>) {
    return this.request(`/public/v1/posts/${postId}/settings`, {
      method: 'PUT',
      body: JSON.stringify({ settings }),
    });
  }

  async getPostAutomation(postId: string) {
    return this.request(`/public/v1/posts/${postId}/automation`, {
      method: 'GET',
    });
  }

  async updatePostAutomation(postId: string, automationId: string | null) {
    return this.request(`/public/v1/posts/${postId}/automation`, {
      method: 'PUT',
      body: JSON.stringify({ automationId }),
    });
  }

  async getAnalytics(integrationId: string, date: string) {
    return this.request(`/public/v1/analytics/${integrationId}?date=${encodeURIComponent(date)}`, {
      method: 'GET',
    });
  }

  async getPostAnalytics(postId: string, date: string) {
    return this.request(`/public/v1/analytics/post/${postId}?date=${encodeURIComponent(date)}`, {
      method: 'GET',
    });
  }

  async listIntegrations(group?: string) {
    const query = group ? `?group=${encodeURIComponent(group)}` : '';
    return this.request(`/public/v1/integrations${query}`, {
      method: 'GET',
    });
  }

  async listGroups() {
    return this.request('/public/v1/groups', {
      method: 'GET',
    });
  }

  async getIntegrationSettings(integrationId: string) {
    return this.request(`/public/v1/integration-settings/${integrationId}`, {
      method: 'GET',
    });
  }

  async triggerIntegrationTool(
    integrationId: string,
    methodName: string,
    data: Record<string, string>
  ) {
    return this.request(`/public/v1/integration-trigger/${integrationId}`, {
      method: 'POST',
      body: JSON.stringify({ methodName, data }),
    });
  }

  async createClipping(data: {
    url: string;
    integrations?: string[];
    clips?: number;
    fit?: 'crop' | 'blur';
  }) {
    return this.request('/public/v1/clipping', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async listClippings(page?: number) {
    const query = page ? `?page=${encodeURIComponent(String(page))}` : '';
    return this.request(`/public/v1/clipping${query}`, {
      method: 'GET',
    });
  }

  async getClipping(id: string) {
    return this.request(`/public/v1/clipping/${id}`, {
      method: 'GET',
    });
  }

  async listAutomationTypes() {
    return this.request('/public/v1/automations/types', {
      method: 'GET',
    });
  }

  async listAutomations() {
    return this.request('/public/v1/automations', {
      method: 'GET',
    });
  }

  async getAutomation(id: string) {
    return this.request(`/public/v1/automations/${id}`, {
      method: 'GET',
    });
  }

  async createAutomation(data: any) {
    return this.request('/public/v1/automations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateAutomation(id: string, data: any) {
    return this.request(`/public/v1/automations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async changeAutomationActivation(id: string, status: boolean) {
    return this.request(`/public/v1/automations/${id}/activate`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  }

  async deleteAutomation(id: string) {
    return this.request(`/public/v1/automations/${id}`, {
      method: 'DELETE',
    });
  }

  private query(params: Record<string, any> = {}) {
    const query = new URLSearchParams(
      Object.entries(params).map(
        ([key, value]): [string, string] => [key, String(value)]
      )
    ).toString();
    return query ? `?${query}` : '';
  }

  async listAdAccounts() {
    return this.request('/public/v1/ads/accounts', {
      method: 'GET',
    });
  }

  async getAdsConnectUrl(network: string) {
    return this.request(`/public/v1/ads/networks/${network}/url`, {
      method: 'GET',
    });
  }

  async getAdsCapabilities(accountId: string) {
    return this.request(`/public/v1/ads/accounts/${accountId}/capabilities`, {
      method: 'GET',
    });
  }

  async getAdsResults(accountId: string, params: Record<string, any>) {
    return this.request(
      `/public/v1/ads/accounts/${accountId}/results${this.query(params)}`,
      { method: 'GET' }
    );
  }

  async getAdsCheck(accountId: string, params: Record<string, any>) {
    return this.request(
      `/public/v1/ads/accounts/${accountId}/check${this.query(params)}`,
      { method: 'GET' }
    );
  }

  async listAdsCampaigns(accountId: string, params: Record<string, any>) {
    return this.request(
      `/public/v1/ads/accounts/${accountId}/campaigns${this.query(params)}`,
      { method: 'GET' }
    );
  }

  async searchAdsTargeting(accountId: string, params: Record<string, any>) {
    return this.request(
      `/public/v1/ads/accounts/${accountId}/targeting${this.query(params)}`,
      { method: 'GET' }
    );
  }

  async getAdsSpendLimit(accountId: string) {
    return this.request(`/public/v1/ads/accounts/${accountId}/limit`, {
      method: 'GET',
    });
  }

  async getAdsHistory(accountId: string, params: Record<string, any>) {
    return this.request(
      `/public/v1/ads/accounts/${accountId}/history${this.query(params)}`,
      { method: 'GET' }
    );
  }

  async listAdsChanges(params: Record<string, any> = {}) {
    return this.request(`/public/v1/ads/changes${this.query(params)}`, {
      method: 'GET',
    });
  }

  async getAdsChange(id: string) {
    return this.request(`/public/v1/ads/changes/${id}`, {
      method: 'GET',
    });
  }

  // kind: status, batch-status, budget, update, duplicate, lookalike, boost,
  // campaign or ad
  async proposeAdsChange(accountId: string, kind: string, data: any) {
    return this.request(
      `/public/v1/ads/accounts/${accountId}/changes/${kind}`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  }
}
