// Reference aes128gcm implementation, used only to check ours in tests.
declare module 'http_ece' {
	const ece: {
		decrypt(buffer: Buffer, params: Record<string, unknown>): Buffer;
	};
	export default ece;
}
