export default function Widget() {
    return (
        <iframe
            src="/widget.html"
            title="Новомученики и исповедники"
            className="w-full h-[800px] border-0 rounded-[12px]"
            loading="lazy"
            sandbox="allow-scripts allow-same-origin"
        />
    );
}
