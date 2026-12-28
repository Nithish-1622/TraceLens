package lens;

/** Scheduling policy shared by both sides of a paired experiment. */
record Execution(Mode mode, int retries, int deadlineMs, Routing routing) {
    enum Mode { PIPELINE, SEQUENTIAL, PARALLEL, ASYNC }
    enum Routing { ROUND_ROBIN, LEAST_BUSY }
    static final Execution DEFAULT=new Execution(Mode.PIPELINE,0,0,Routing.ROUND_ROBIN);
    Execution {
        if(mode==null||routing==null||retries<0||retries>3||deadlineMs<0||deadlineMs>600000)
            throw new IllegalArgumentException("Invalid execution policy");
    }
}
