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

// Request wrapper for fetch
export async function makeFetchRequest(requestFn, onSuccess, onFail) {
    try {
        const res = await requestFn();
        const data = await res.json();

        if (!res.ok){
            throw new Error(data);
        }
        onSuccess(data);
    } catch (err) {
        onFail(err.message);
    }
}