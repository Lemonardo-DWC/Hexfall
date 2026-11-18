// request wrapper
// onSuccess gets the response body, onFail gets an error message string
async function makeRequest(requestFn, onSuccess, onFail) {
	try {
		const res = await requestFn();
		onSuccess(res.data);
	} catch (err) {
		const backendMessage = err.response?.data;
		onFail(typeof backendMessage === 'string' ? backendMessage : err.message);
	}
}

export default makeRequest;
