const {expect} = require('@playwright/test');

exports.ApiBase = class ApiBase {

    constructor(request) {
        this.request = request;
    }

    async assignRequestData(reqData){
        this.requestData = reqData;
        return this;
    }

    async assignQueryParams(queryParamsData) {
        this.queryParamsData = queryParamsData;
    }

    async makeApiRequest(endPoint, apiType) {
        switch (apiType) {
            case 'GET':
                return this.makeApiGetRequest(endPoint);
            default:
                logger.error(`Invalid API type ${apiType}`);
                throw new Error('Invalid API Type');
        }
    }

    async makeApiGetRequest(path) {
        return this.request.get(baseUrl+path, {
            params: this.queryParamsData,
            maxRedirects: 10,
        });
    }
}