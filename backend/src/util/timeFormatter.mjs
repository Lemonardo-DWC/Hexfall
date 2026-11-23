// takes a Date object and returns a formatted time string
function formatTimeString(time) {

	const options = {
		year: "numeric",
		month: "numeric",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		second: "numeric",
		hour12: false,
	};

	return Intl.DateTimeFormat("en-US", options).format(time);
}

export default formatTimeString;
