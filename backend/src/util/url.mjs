// takes a url string and returns a url string with the
// provided query parameter key-value pair appended
export function addQueryParam(url, key, value) {

	const newUrl = new URL(url);
	const params = newUrl.searchParams;

	params.append(key, value);

	return newUrl.toString();
}
